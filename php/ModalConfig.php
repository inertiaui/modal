<?php

namespace InertiaUI\Modal;

use Illuminate\Contracts\Support\Arrayable;
use InvalidArgumentException;

class ModalConfig implements Arrayable
{
    /**
     * The maximum widths of the modal, named after the sizes of Tailwind.
     *
     * @var list<string>
     */
    protected const MAX_WIDTHS = ['sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl', '7xl', 'full'];

    /**
     * The Tailwind breakpoints below which the modal may fill the screen or show as a bottom sheet.
     *
     * @var list<string>
     */
    protected const BREAKPOINTS = ['sm', 'md', 'lg', 'xl', '2xl'];

    /**
     * The classes of the parts of the modal, by part, such as the panel or title.
     *
     * @var array<string, string>
     */
    protected array $partClasses = [];

    /**
     * Create a new modal configuration instance.
     */
    public function __construct(
        protected ?ModalType $type = null,
        protected ?bool $closeButton = null,
        protected ?bool $closeExplicitly = null,
        protected ?string $maxWidth = null,
        protected ?ModalPosition $position = null,
        protected ?bool $closeOnClickOutside = null,
        protected ?bool $blocking = null,
        protected ?string $stack = null,
        protected ?ModalRole $role = null,
        protected ?ModalScroll $scroll = null,
        protected ?bool $closeOnEscape = null,
        protected ?string $initialFocus = null,
        protected ?string $finalFocus = null,
        protected ?bool $fullscreen = null,
        protected string|false|null $fullscreenBelow = null,
        protected ?bool $swipeToClose = null,
        protected string|false|null $sheetBelow = null,
        protected bool|array|null $reloadOnClose = null,
    ) {
        //
    }

    /**
     * Create a new modal configuration.
     */
    public static function make(): self
    {
        return new self;
    }

    /**
     * Create a new modal configuration.
     */
    public static function new(): self
    {
        return new self;
    }

    /**
     * Show the page as a modal.
     */
    public function modal(): self
    {
        $this->type = ModalType::Modal;

        return $this;
    }

    /**
     * Show the page as a slideover.
     */
    public function slideover(): self
    {
        $this->type = ModalType::Slideover;

        return $this;
    }

    /**
     * Set whether the modal shows a close button.
     */
    public function closeButton(?bool $closeButton = true): self
    {
        $this->closeButton = $closeButton;

        return $this;
    }

    /**
     * Set whether the modal only closes through an explicit action, such as its close button,
     * instead of through a click outside it or the Escape key.
     */
    public function closeExplicitly(?bool $closeExplicitly = true): self
    {
        $this->closeExplicitly = $closeExplicitly;

        return $this;
    }

    /**
     * Set whether a click outside the modal closes it.
     */
    public function closeOnClickOutside(?bool $closeOnClickOutside = true): self
    {
        $this->closeOnClickOutside = $closeOnClickOutside;

        return $this;
    }

    /**
     * Set whether the Escape key closes the modal.
     */
    public function closeOnEscape(?bool $closeOnEscape = true): self
    {
        $this->closeOnEscape = $closeOnEscape;

        return $this;
    }

    /**
     * Set the CSS selector of the element in the modal to focus once it opens.
     */
    public function initialFocus(?string $selector): self
    {
        $this->initialFocus = $selector;

        return $this;
    }

    /**
     * Set the CSS selector of the element on the page to focus once the modal closes.
     */
    public function finalFocus(?string $selector): self
    {
        $this->finalFocus = $selector;

        return $this;
    }

    /**
     * Set whether the modal blocks the page beneath it, or leaves the page interactive.
     */
    public function blocking(?bool $blocking = true): self
    {
        $this->blocking = $blocking;

        return $this;
    }

    /**
     * Set the maximum width of the modal, from sm to 7xl or full.
     */
    public function maxWidth(string $maxWidth): self
    {
        if (! in_array($maxWidth, static::MAX_WIDTHS, true)) {
            throw new InvalidArgumentException('Invalid max width provided. Please use a value between sm and 7xl, or full.');
        }

        $this->maxWidth = $maxWidth;

        return $this;
    }

    /**
     * Set whether the modal fills the screen, without the margin, radius, and border around its panel.
     */
    public function fullscreen(?bool $fullscreen = true): self
    {
        $this->fullscreen = $fullscreen;

        return $this;
    }

    /**
     * Set the Tailwind breakpoint below which the modal fills the screen, or false to never fill it.
     */
    public function fullscreenBelow(string|false|null $breakpoint): self
    {
        $this->guardAgainstInvalidBreakpoint($breakpoint);

        $this->fullscreenBelow = $breakpoint;

        return $this;
    }

    /**
     * Set whether swiping a slideover toward its edge, or a bottom sheet down, closes it on touch screens.
     */
    public function swipeToClose(?bool $swipeToClose = true): self
    {
        $this->swipeToClose = $swipeToClose;

        return $this;
    }

    /**
     * Set the Tailwind breakpoint below which the modal shows as a bottom sheet, or false to never show it as one.
     */
    public function sheetBelow(string|false|null $breakpoint): self
    {
        $this->guardAgainstInvalidBreakpoint($breakpoint);

        $this->sheetBelow = $breakpoint;

        return $this;
    }

    /**
     * Set whether the modal reloads the modal beneath it, or the page, once the user closes it.
     * Only and except reload some of their props, like a partial reload.
     *
     * @param  list<string>|null  $only
     * @param  list<string>|null  $except
     */
    public function reloadOnClose(?bool $reloadOnClose = true, ?array $only = null, ?array $except = null): self
    {
        $props = array_filter(['only' => $only, 'except' => $except], fn (?array $props): bool => ! is_null($props));

        $this->reloadOnClose = $reloadOnClose && $props ? $props : $reloadOnClose;

        return $this;
    }

    /**
     * Set the classes of a part of the modal, which win over its default classes. Null removes them.
     *
     * @param  list<string>|string|null  $class
     */
    public function partClass(string $part, array|string|null $class): self
    {
        if (is_array($class)) {
            $class = collect($class)
                ->map(fn (string $class): string => trim($class))
                ->filter()
                ->unique()
                ->implode(' ');
        }

        if (blank($class)) {
            unset($this->partClasses[$part]);
        } else {
            $this->partClasses[$part] = trim($class);
        }

        return $this;
    }

    /**
     * Set the classes of several parts of the modal, by part.
     *
     * @param  array<string, list<string>|string|null>  $classes
     */
    public function partClasses(array $classes): self
    {
        foreach ($classes as $part => $class) {
            $this->partClass($part, $class);
        }

        return $this;
    }

    /**
     * Set the position of the modal on the screen.
     */
    public function position(?ModalPosition $position): self
    {
        $this->position = $position;

        return $this;
    }

    /**
     * Set how the modal looks while another modal is open above it, such as cascade, dim, hide, blur,
     * or the name of a stack style of your own.
     */
    public function stack(?string $stack): self
    {
        $this->stack = $stack;

        return $this;
    }

    /**
     * Set the role of the dialog, such as an alert dialog for an urgent message that needs a response.
     */
    public function role(?ModalRole $role): self
    {
        $this->role = $role;

        return $this;
    }

    /**
     * Set what scrolls once the modal is taller than the screen, the screen around it or only its body.
     */
    public function scroll(?ModalScroll $scroll): self
    {
        $this->scroll = $scroll;

        return $this;
    }

    /**
     * Position the modal or slideover at the bottom of the screen.
     */
    public function bottom(): self
    {
        return $this->position(ModalPosition::Bottom);
    }

    /**
     * Center the modal on the screen.
     */
    public function center(): self
    {
        return $this->position(ModalPosition::Center);
    }

    /**
     * Position the slideover on the left side of the screen.
     */
    public function left(): self
    {
        return $this->position(ModalPosition::Left);
    }

    /**
     * Position the slideover on the right side of the screen.
     */
    public function right(): self
    {
        return $this->position(ModalPosition::Right);
    }

    /**
     * Position the modal or slideover at the top of the screen.
     */
    public function top(): self
    {
        return $this->position(ModalPosition::Top);
    }

    /**
     * Ensure a breakpoint given as a string is one of the Tailwind breakpoints.
     */
    protected function guardAgainstInvalidBreakpoint(string|false|null $breakpoint): void
    {
        if (is_string($breakpoint) && ! in_array($breakpoint, static::BREAKPOINTS, true)) {
            throw new InvalidArgumentException('Invalid breakpoint provided. Please use sm, md, lg, xl, or 2xl.');
        }
    }

    /**
     * Get the instance as an array.
     */
    public function toArray(): array
    {
        return [
            'type' => $this->type?->value,
            'modal' => $this->type === ModalType::Modal,
            'slideover' => $this->type === ModalType::Slideover,
            'closeButton' => $this->closeButton,
            'closeExplicitly' => $this->closeExplicitly,
            'closeOnClickOutside' => $this->closeOnClickOutside,
            'closeOnEscape' => $this->closeOnEscape,
            'initialFocus' => $this->initialFocus,
            'finalFocus' => $this->finalFocus,
            'blocking' => $this->blocking,
            'maxWidth' => $this->maxWidth,
            'partClasses' => $this->partClasses ?: null,
            'position' => $this->position?->value,
            'stack' => $this->stack,
            'role' => $this->role?->value,
            'scroll' => $this->scroll?->value,
            'fullscreen' => $this->fullscreen,
            'fullscreenBelow' => $this->fullscreenBelow,
            'swipeToClose' => $this->swipeToClose,
            'sheetBelow' => $this->sheetBelow,
            'reloadOnClose' => $this->reloadOnClose,
        ];
    }
}
