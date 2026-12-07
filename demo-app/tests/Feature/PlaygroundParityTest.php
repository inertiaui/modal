<?php

namespace Tests\Feature;

use Illuminate\Filesystem\Filesystem;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Session\Middleware\StartSession;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Route;
use Illuminate\Testing\TestResponse;
use Illuminate\View\Middleware\ShareErrorsFromSession;
use Inertia\Inertia;
use Inertia\Middleware;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

/**
 * The scenarios of tests/Fixtures/playground-parity.json, which the stand-in for Laravel in
 * docs/playground answers as well, so the live examples of the docs keep behaving like an
 * application that runs Inertia Modal on Laravel. To write the pages Laravel answers into
 * the fixture, such as for a new scenario, run this test with UPDATE_PARITY_FIXTURES=1.
 */
class PlaygroundParityTest extends TestCase
{
    /**
     * The fixture file with the requests of each scenario and the pages Laravel answers.
     */
    protected const FIXTURES = __DIR__.'/../Fixtures/playground-parity.json';

    /**
     * The contacts the routes of the scenarios show.
     *
     * @var list<array{id: int, name: string, company: string}>
     */
    protected const CONTACTS = [
        ['id' => 1, 'name' => 'Ava Thompson', 'company' => 'Acme Inc.'],
        ['id' => 2, 'name' => 'Liam Carter', 'company' => 'Globex'],
    ];

    /**
     * The keys of the page that the frontend reads.
     *
     * @var list<string>
     */
    protected const PAGE_KEYS = ['component', 'url', 'props', 'flash', 'deferredProps', 'mergeProps', 'prependProps', 'scrollProps'];

    protected function setUp(): void
    {
        parent::setUp();

        Route::middleware([StartSession::class, ShareErrorsFromSession::class, ParityInertiaMiddleware::class])
            ->prefix('parity')
            ->group(function (): void {
                Route::get('contacts', fn () => Inertia::render('Parity/Contacts', ['contacts' => static::CONTACTS]));

                Route::get('contacts/{contact}', fn (int $contact) => Inertia::modal('Parity/ShowContact', [
                    'contact' => static::CONTACTS[$contact - 1],
                ])->baseUrl('/parity/contacts'));

                Route::put('contacts/{contact}', function (Request $request) {
                    $request->validate(['name' => 'required']);

                    return $request->boolean('with_result')
                        ? back()->closeModal(result: ['saved' => true])
                        : back()->closeModal();
                });

                Route::get('invoices/{invoice}', fn (int $invoice) => Inertia::modal('Parity/Invoice', [
                    'invoice' => ['number' => "INV-{$invoice}"],
                    'lines' => Inertia::defer(fn (): array => [['description' => 'Design review']]),
                ])->baseUrl('/parity/invoices'));

                Route::get('activity/log', fn (Request $request) => Inertia::modal('Parity/ActivityLog', [
                    'events' => Inertia::scroll(fn (): LengthAwarePaginator => $this->events($request->integer('page', 1))),
                ])->baseUrl('/parity/activity'));
            });
    }

    /**
     * Get one page of five events, two per page.
     */
    protected function events(int $page): LengthAwarePaginator
    {
        $events = collect(range(1, 5))->map(fn (int $id): array => ['id' => $id]);

        return new LengthAwarePaginator($events->forPage($page, 2)->values(), $events->count(), 2, $page);
    }

    public static function scenarios(): iterable
    {
        foreach ((new Filesystem)->json(static::FIXTURES, JSON_THROW_ON_ERROR) as $scenario) {
            yield $scenario['name'] => [$scenario];
        }
    }

    #[Test]
    #[DataProvider('scenarios')]
    public function laravel_answers_the_scenario_with_the_page_of_the_fixture(array $scenario): void
    {
        $page = $this->pageOf($this->send($scenario['request']));

        if (env('UPDATE_PARITY_FIXTURES')) {
            $this->updateFixture($scenario['name'], $page);
        }

        $this->assertSame($scenario['page'], $page);
    }

    /**
     * Send the request of a scenario, and follow its redirects with the same headers, like the browser.
     */
    protected function send(array $request): TestResponse
    {
        $headers = $request['headers'] ?? [];

        if (isset($headers['X-Inertia'])) {
            $headers['X-Inertia-Version'] = ParityInertiaMiddleware::VERSION;
        }

        // The call method only sends the headers it's given, while the redirects
        // it follows send the default headers, so we will set them both ways.
        return $this->withHeaders($headers)
            ->followingRedirects()
            ->call(
                method: $request['method'],
                uri: $request['url'],
                parameters: $request['data'] ?? [],
                server: $this->transformHeadersToServerVars($headers),
            );
    }

    /**
     * Get the parts of the page that the frontend reads, in the order of their keys.
     */
    protected function pageOf(TestResponse $response): array
    {
        $response->assertOk();

        // The page of a direct visit holds objects, such as the empty errors, so we will
        // encode it like the JSON of an Inertia visit to compare both the same way.
        $page = $response->headers->has('X-Inertia')
            ? $response->json()
            : json_decode(json_encode($response->viewData('page')), true);

        // The stand-in for Laravel answers a scroll prop with the items of the paginator,
        // as the InfiniteScroll component only reads those and the scroll metadata of the
        // page, so we will leave the rest of the paginator out of the comparison here.
        foreach (array_keys($page['scrollProps'] ?? []) as $prop) {
            $page['props'][$prop] = Arr::only($page['props'][$prop], 'data');
        }

        return $this->sortKeys(Arr::only(array_filter($page, fn ($value): bool => $value !== []), static::PAGE_KEYS));
    }

    /**
     * Sort the keys of the array and its nested arrays, leaving lists in their order.
     */
    protected function sortKeys(array $value): array
    {
        if (! array_is_list($value)) {
            ksort($value);
        }

        return array_map(fn ($item) => is_array($item) ? $this->sortKeys($item) : $item, $value);
    }

    /**
     * Write the page of the scenario into the fixture file.
     */
    protected function updateFixture(string $name, array $page): void
    {
        $filesystem = new Filesystem;

        $scenarios = collect($filesystem->json(static::FIXTURES, JSON_THROW_ON_ERROR))
            ->map(fn (array $scenario): array => $scenario['name'] === $name ? [...$scenario, 'page' => $page] : $scenario);

        $filesystem->put(static::FIXTURES, json_encode($scenarios, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES).PHP_EOL);
    }
}

/**
 * The Inertia middleware of the scenarios, which shares nothing but the validation errors.
 */
class ParityInertiaMiddleware extends Middleware
{
    /**
     * The asset version the requests of the scenarios send.
     */
    public const VERSION = 'parity';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return static::VERSION;
    }
}
