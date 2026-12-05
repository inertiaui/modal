<?php

namespace InertiaUI\Modal;

use BackedEnum;
use Illuminate\Contracts\Support\Arrayable;
use Illuminate\Contracts\Support\Responsable;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\ProvidesInertiaProperties;
use Symfony\Component\HttpFoundation\Response;
use UnitEnum;

class Modal implements Responsable
{
    /**
     * The header the frontend sends with the ID of a modal it is opening.
     */
    const HEADER_MODAL = 'X-InertiaUI-Modal';

    /**
     * The header the frontend sends with the URL of the page beneath the open modals.
     */
    const HEADER_BASE_URL = 'X-InertiaUI-Modal-Base-Url';

    /**
     * The prop that tells the frontend the page is a modal.
     */
    const PROP = '_inertiaui_modal';

    /**
     * The URL of the page to render beneath the modal on a direct visit.
     */
    protected ?string $baseUrl = null;

    /**
     * Indicates if the modal replaces the modal it is opened from.
     */
    protected bool $replace = false;

    /**
     * Create a new modal response.
     *
     * @param  array<array-key, mixed>|Arrayable<array-key, mixed>|ProvidesInertiaProperties  $props
     */
    public function __construct(
        protected BackedEnum|UnitEnum|string $component,
        protected array|Arrayable|ProvidesInertiaProperties $props = [],
    ) {
        //
    }

    /**
     * Set the URL of the page to render beneath the modal on a direct visit.
     */
    public function baseUrl(string $baseUrl): static
    {
        $this->baseUrl = $baseUrl;

        return $this;
    }

    /**
     * Set the URL of the page to render beneath the modal on a direct visit, using a named route.
     */
    public function baseRoute(BackedEnum|string $name, mixed $parameters = [], bool $absolute = true): static
    {
        return $this->baseUrl(route($name, $parameters, $absolute));
    }

    /**
     * Replace the modal it is opened from instead of stacking on top of it.
     */
    public function replace(bool $replace = true): static
    {
        $this->replace = $replace;

        return $this;
    }

    /**
     * Get the URL of the page to render beneath the modal on a direct visit.
     */
    public function getBaseUrl(): ?string
    {
        return $this->baseUrl;
    }

    /**
     * Get the component of the modal.
     */
    public function getComponent(): BackedEnum|UnitEnum|string
    {
        return $this->component;
    }

    /**
     * Get the props of the modal.
     *
     * @return array<array-key, mixed>|Arrayable<array-key, mixed>|ProvidesInertiaProperties
     */
    public function getProps(): array|Arrayable|ProvidesInertiaProperties
    {
        return $this->props;
    }

    /**
     * Resolve the URL of the page beneath the modal.
     */
    public function resolveBaseUrl(Request $request): ?string
    {
        // An open modal stack sends its base URL, and a visit by the Inertia router
        // falls back to the page it came from. A direct visit, such as a refresh or
        // a link from another site, uses the URL given to baseUrl() or baseRoute().
        $candidates = [
            [$request->header(self::HEADER_BASE_URL), true],
            [$request->header('X-Inertia') ? $request->headers->get('referer') : null, true],
            [$this->baseUrl, false],
        ];

        foreach ($candidates as [$url, $fromBrowser]) {
            if (! is_string($url) || $url === '') {
                continue;
            }

            // URLs from the browser must share the origin of the application, and we
            // will skip a URL that points to the modal itself, since a modal can
            // never be the page beneath itself, then try the next candidate.
            $url = BaseUrl::normalize($request, $url, $fromBrowser);

            if ($url !== null && ! BaseUrl::pointsTo($request, $url)) {
                return $url;
            }
        }

        return null;
    }

    /**
     * Render the modal as an Inertia page, marked with its base URL.
     */
    public function toResponse($request): Response
    {
        return Inertia::render($this->component, $this->props)
            ->with(self::PROP, [
                'baseUrl' => $this->resolveBaseUrl($request),
                'replace' => $this->replace,
            ])
            ->toResponse($request);
    }
}
