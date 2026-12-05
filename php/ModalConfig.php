<?php

declare(strict_types=1);

namespace InertiaUI\Modal;

use Illuminate\Contracts\Support\Arrayable;
use InvalidArgumentException;

class ModalConfig implements Arrayable
{
    public function __construct(
        protected ?ModalType $type = null,
        protected ?bool $closeButton = null,
        protected ?bool $closeExplicitly = null,
        protected ?string $maxWidth = null,
        protected ?string $paddingClasses = null,
        protected ?string $panelClasses = null,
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
    ) {
        //
    }

    /**
     * Creates a new instance of the modal configuration.
     */
    public static function make(): self
    {
        return new self;
    }

    /**
     * Creates a new instance of the modal configuration.
     */
    public static function new(): self
    {
        return new self;
    }

    /**
     * Sets the type to Modal.
     */
    public function modal(): self
    {
        $this->type = ModalType::Modal;

        return $this;
    }

    /**
     * Sets the type to Slideover.
     */
    public function slideover(): self
    {
        $this->type = ModalType::Slideover;

        return $this;
    }

    /**
     * Controls the visibility of the close button in the modal.
     */
    public function closeButton(?bool $closeButton = true): self
    {
        $this->closeButton = $closeButton;

        return $this;
    }

    /**
     * Determines if the modal requires an explicit closing action, e.g.
     * no clicking outside the modal to close it and no escape key to close it.
     */
    public function closeExplicitly(?bool $closeExplicitly = true): self
    {
        $this->closeExplicitly = $closeExplicitly;

        return $this;
    }

    /**
     * Determines if clicking outside the modal closes it.
     */
    public function closeOnClickOutside(?bool $closeOnClickOutside = true): self
    {
        $this->closeOnClickOutside = $closeOnClickOutside;

        return $this;
    }

    /**
     * Determines if pressing the Escape key closes the modal.
     */
    public function closeOnEscape(?bool $closeOnEscape = true): self
    {
        $this->closeOnEscape = $closeOnEscape;

        return $this;
    }

    /**
     * Sets the CSS selector of the element in the modal to focus once it opens.
     */
    public function initialFocus(?string $selector): self
    {
        $this->initialFocus = $selector;

        return $this;
    }

    /**
     * Sets the CSS selector of the element on the page to focus once the modal closes.
     */
    public function finalFocus(?string $selector): self
    {
        $this->finalFocus = $selector;

        return $this;
    }

    /**
     * Determines if the modal blocks the page beneath it. A modal that doesn't
     * block leaves the page interactive.
     */
    public function blocking(?bool $blocking = true): self
    {
        $this->blocking = $blocking;

        return $this;
    }

    /**
     * Sets the maximum width of the modal using Tailwind conventions.
     */
    public function maxWidth(?string $maxWidth): self
    {
        if (! in_array($maxWidth, ['sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl', '7xl', 'full'], true)) {
            throw new InvalidArgumentException('Invalid max width provided. Please use a value between sm and 7xl, or full.');
        }

        $this->maxWidth = $maxWidth;

        return $this;
    }

    /**
     * Determines if the modal fills the screen, without the margin, radius,
     * and border around its panel.
     */
    public function fullscreen(?bool $fullscreen = true): self
    {
        $this->fullscreen = $fullscreen;

        return $this;
    }

    /**
     * Makes the modal fill the screen below a Tailwind breakpoint, from sm to
     * 2xl. False keeps it from filling the screen at any width.
     */
    public function fullscreenBelow(string|false|null $breakpoint): self
    {
        if (is_string($breakpoint) && ! in_array($breakpoint, ['sm', 'md', 'lg', 'xl', '2xl'], true)) {
            throw new InvalidArgumentException('Invalid breakpoint provided. Please use sm, md, lg, xl, or 2xl.');
        }

        $this->fullscreenBelow = $breakpoint;

        return $this;
    }

    /**
     * Determines if swiping the slideover toward its edge, or a bottom sheet
     * down, closes it on touch screens.
     */
    public function swipeToClose(?bool $swipeToClose = true): self
    {
        $this->swipeToClose = $swipeToClose;

        return $this;
    }

    /**
     * Shows the modal or slideover as a bottom sheet below a Tailwind
     * breakpoint, from sm to 2xl. False keeps it from showing as a sheet at
     * any width.
     */
    public function sheetBelow(string|false|null $breakpoint): self
    {
        if (is_string($breakpoint) && ! in_array($breakpoint, ['sm', 'md', 'lg', 'xl', '2xl'], true)) {
            throw new InvalidArgumentException('Invalid breakpoint provided. Please use sm, md, lg, xl, or 2xl.');
        }

        $this->sheetBelow = $breakpoint;

        return $this;
    }

    /**
     * Defines custom padding classes for the modal content
     */
    public function paddingClasses(?string $paddingClasses): self
    {
        $this->paddingClasses = $paddingClasses;

        return $this;
    }

    /**
     * Sets custom classes for the modal panel element
     */
    public function panelClasses(?string $panelClasses): self
    {
        $this->panelClasses = $panelClasses;

        return $this;
    }

    /**
     * Sets the position of the modal on the screen
     */
    public function position(?ModalPosition $position): self
    {
        $this->position = $position;

        return $this;
    }

    /**
     * Sets how the modal looks while another modal is open above it: cascade,
     * dim, hide, blur, or the name of your own stack style.
     */
    public function stack(?string $stack): self
    {
        $this->stack = $stack;

        return $this;
    }

    /**
     * Sets the role of the dialog. An alert dialog interrupts the user with an
     * urgent message that needs a response, such as a confirmation.
     */
    public function role(?ModalRole $role): self
    {
        $this->role = $role;

        return $this;
    }

    /**
     * Sets what scrolls once the modal is taller than the screen: the screen
     * around the modal, or only its body, so the header and footer stay in view.
     */
    public function scroll(?ModalScroll $scroll): self
    {
        $this->scroll = $scroll;

        return $this;
    }

    /**
     * Positions the modal, or the slideover, at the bottom of the screen
     */
    public function bottom(): self
    {
        return $this->position(ModalPosition::Bottom);
    }

    /**
     * Centers the modal on the screen
     */
    public function center(): self
    {
        return $this->position(ModalPosition::Center);
    }

    /**
     * Positions the slideover at the left side of the screen
     */
    public function left(): self
    {
        return $this->position(ModalPosition::Left);
    }

    /**
     * Positions the slideover at the right side of the screen
     */
    public function right(): self
    {
        return $this->position(ModalPosition::Right);
    }

    /**
     * Positions the modal, or the slideover, at the top of the screen
     */
    public function top(): self
    {
        return $this->position(ModalPosition::Top);
    }

    /**
     * Converts the modal configuration to an array.
     */
    public function toArray(): array
    {
        return [
            'type' => $this->type?->value,
            'modal' => $this->type instanceof ModalType && $this->type === ModalType::Modal,
            'slideover' => $this->type instanceof ModalType && $this->type === ModalType::Slideover,
            'closeButton' => $this->closeButton,
            'closeExplicitly' => $this->closeExplicitly,
            'closeOnClickOutside' => $this->closeOnClickOutside,
            'closeOnEscape' => $this->closeOnEscape,
            'initialFocus' => $this->initialFocus,
            'finalFocus' => $this->finalFocus,
            'blocking' => $this->blocking,
            'maxWidth' => $this->maxWidth,
            'paddingClasses' => $this->paddingClasses,
            'panelClasses' => $this->panelClasses,
            'position' => $this->position?->value,
            'stack' => $this->stack,
            'role' => $this->role?->value,
            'scroll' => $this->scroll?->value,
            'fullscreen' => $this->fullscreen,
            'fullscreenBelow' => $this->fullscreenBelow,
            'swipeToClose' => $this->swipeToClose,
            'sheetBelow' => $this->sheetBelow,
        ];
    }
}
