<?php

declare(strict_types=1);

namespace InertiaUI\Modal;

use Illuminate\Http\RedirectResponse;
use Illuminate\Routing\Events\RouteMatched;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\ServiceProvider;
use Illuminate\Testing\TestResponse;
use Inertia\Inertia;
use Inertia\ResponseFactory;
use Inertia\Testing\AssertableInertia;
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
        // Inertia::modal('Users/Edit', ['user' => $user])
        ResponseFactory::macro('modal', fn ($component, $props = []): Modal => new Modal($component, $props));

        // Close modals after the redirect, e.g. return back()->closeModal()
        RedirectResponse::macro('closeModal', function (bool $all = false): RedirectResponse {
            /** @var RedirectResponse $this */
            Inertia::flash(ModalServiceProvider::FLASH_CLOSE, $all ? 'all' : 'top');

            return $this;
        });

        // Close modals from any response, e.g. Inertia::closeModal()
        ResponseFactory::macro('closeModal', function (bool $all = false): void {
            Inertia::flash(ModalServiceProvider::FLASH_CLOSE, $all ? 'all' : 'top');
        });

        $this->useBaseUrlAsPreviousUrl();
        $this->registerTestingMacros();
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
