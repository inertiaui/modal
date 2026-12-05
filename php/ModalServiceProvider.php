<?php

namespace InertiaUI\Modal;

use Illuminate\Contracts\Support\Arrayable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Routing\Events\RouteMatched;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\ServiceProvider;
use Illuminate\Testing\TestResponse;
use Inertia\Inertia;
use Inertia\ResponseFactory;
use Inertia\Testing\AssertableInertia;
use InvalidArgumentException;
use PHPUnit\Framework\Assert;

class ModalServiceProvider extends ServiceProvider
{
    /**
     * The flash key that tells the frontend to close modals.
     */
    const FLASH_CLOSE = '_inertiaui_modal_close';

    /**
     * Boot the Inertia Modal package.
     */
    public function boot(): void
    {
        $this->registerModalMacro();
        $this->registerCloseModalMacros();
        $this->useBaseUrlAsPreviousUrl();
        $this->registerTestingMacros();
    }

    /**
     * Register the Inertia::modal() macro, which renders a page as a modal.
     */
    protected function registerModalMacro(): void
    {
        // Inertia::modal('Users/Edit', ['user' => $user])
        ResponseFactory::macro('modal', fn ($component, $props = []): Modal => new Modal($component, $props));
    }

    /**
     * Register the closeModal() macros of redirects and the Inertia response factory.
     */
    protected function registerCloseModalMacros(): void
    {
        $flashClose = $this->flashCloseInstruction(...);

        // Close modals after the redirect, e.g. return back()->closeModal(result: ['id' => $role->id])
        RedirectResponse::macro('closeModal', function (
            bool $all = false,
            int $levels = 1,
            mixed $result = null,
        ) use ($flashClose): RedirectResponse {
            /** @var RedirectResponse $this */
            $flashClose($all, $levels, $result);

            return $this;
        });

        // Close modals from any response, e.g. Inertia::closeModal(levels: 2)
        ResponseFactory::macro('closeModal', function (
            bool $all = false,
            int $levels = 1,
            mixed $result = null,
        ) use ($flashClose): void {
            $flashClose($all, $levels, $result);
        });
    }

    /**
     * Flash the instruction to close the top modals, or all of them, with the result
     * that the lowest of the closed modals returns to the page or modal beneath it.
     */
    protected function flashCloseInstruction(bool $all, int $levels, mixed $result): void
    {
        if ($levels < 1) {
            throw new InvalidArgumentException("Closing modals needs at least one level, {$levels} given.");
        }

        if ($result === null && ($all || $levels === 1)) {
            Inertia::flash(self::FLASH_CLOSE, $all ? 'all' : 'top');

            return;
        }

        $instruction = $all ? ['all' => true] : ['levels' => $levels];

        if ($result !== null) {
            $instruction['result'] = $result instanceof Arrayable ? $result->toArray() : $result;
        }

        Inertia::flash(self::FLASH_CLOSE, $instruction);
    }

    /**
     * Point the Referer of requests made while modals are open to the page beneath
     * them, so back() and validation redirects return there instead of to the
     * URL of a modal in the address bar.
     */
    protected function useBaseUrlAsPreviousUrl(): void
    {
        Event::listen(RouteMatched::class, function (RouteMatched $event): void {
            $request = $event->request;
            $baseUrl = $request->header(Modal::HEADER_BASE_URL);

            if (! is_string($baseUrl) || $baseUrl === '') {
                return;
            }

            $path = BaseUrl::normalize($request, $baseUrl);

            if ($path !== null) {
                $request->headers->set('referer', $request->getSchemeAndHttpHost().$path);
            }
        });
    }

    /**
     * Register the assertModal() test assertion.
     */
    protected function registerTestingMacros(): void
    {
        if (! class_exists(TestResponse::class) || ! class_exists(AssertableInertia::class)) {
            return;
        }

        TestResponse::macro('assertModal', function (?string $component = null, ?string $baseUrl = null): TestResponse {
            /** @var TestResponse $this */
            $page = AssertableInertia::fromTestResponse($this)->toArray();

            Assert::assertArrayHasKey(Modal::PROP, $page['props'], 'The response is not a modal.');

            if ($component !== null) {
                Assert::assertSame($component, $page['component'], 'Unexpected modal component.');
            }

            if (func_num_args() > 1) {
                Assert::assertSame($baseUrl, $page['props'][Modal::PROP]['baseUrl'], 'Unexpected modal base URL.');
            }

            return $this;
        });
    }
}
