<?php

namespace Tests\Feature;

use Illuminate\Filesystem\Filesystem;
use Illuminate\Http\Request;
use Illuminate\Routing\Events\RouteMatched;
use Illuminate\Routing\Route;
use InertiaUI\Modal\Modal;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

/**
 * The base URLs of tests/Fixtures/base-urls.json, which the tests of the
 * inertiaui-modal crate in rust/ read as well, so Laravel PHP and Laravel Rust
 * pick the same page beneath a modal and redirect back to the same URL.
 */
class BaseUrlFixturesTest extends TestCase
{
    public static function fixtures(): iterable
    {
        $fixtures = (new Filesystem)->json(__DIR__.'/../Fixtures/base-urls.json', JSON_THROW_ON_ERROR);

        foreach ($fixtures as $fixture) {
            yield $fixture['name'] => [$fixture];
        }
    }

    #[Test]
    #[DataProvider('fixtures')]
    public function it_resolves_the_urls_of_the_fixture(array $fixture)
    {
        $request = $this->requestFor($fixture);
        $modal = new Modal('Component');

        if (isset($fixture['configured'])) {
            $modal->baseUrl($fixture['configured']);
        }

        // A known difference holds what Laravel PHP does instead, so the test notices once it matches Laravel Rust
        $expected = $fixture['laravelPhp'] ?? $fixture['expected'];

        if (isset($expected['throws'])) {
            $this->expectException($expected['throws']);
        }

        event(new RouteMatched(new Route('GET', '/', fn () => null), $request));

        $this->assertSame($expected, [
            'baseUrl' => $modal->resolveBaseUrl($request),
            'previousUrl' => $request->headers->get('referer'),
        ]);
    }

    /**
     * Create the request of the given fixture.
     */
    protected function requestFor(array $fixture): Request
    {
        $request = Request::create($fixture['request']);

        if ($fixture['inertia']) {
            $request->headers->set('X-Inertia', 'true');
        }

        if (isset($fixture['header'])) {
            $request->headers->set(Modal::HEADER_BASE_URL, $fixture['header']);
        }

        if (isset($fixture['referer'])) {
            $request->headers->set('referer', $fixture['referer']);
        }

        return $request;
    }
}
