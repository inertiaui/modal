<?php

namespace InertiaUI\Modal\Testing;

/**
 * The selectors of the modals, for browser tests with the Pest browser plugin.
 *
 * @example
 * // In your tests/Pest.php:
 * use InertiaUI\Modal\Testing\PestModalHelpers;
 *
 * function waitForModalSelector(int $index = 0): string {
 *     return PestModalHelpers::waitForModalSelector($index);
 * }
 */
class PestModalHelpers
{
    /**
     * Get the selector of a modal that finished its enter animation.
     */
    public static function waitForModalSelector(int $index = 0): string
    {
        return '.im-dialog[data-inertiaui-modal-index="'.$index.'"] div[data-inertiaui-modal-entered="true"]';
    }

    /**
     * Get the selector of a modal.
     */
    public static function modalSelector(int $index = 0): string
    {
        return '.im-dialog[data-inertiaui-modal-index="'.$index.'"]';
    }

    /**
     * Get the selector of the close button of a modal.
     */
    public static function closeButtonSelector(int $index = 0): string
    {
        return '.im-dialog[data-inertiaui-modal-index="'.$index.'"] .im-close-button';
    }

    /**
     * Get the selector of the content of a modal.
     */
    public static function modalContentSelector(int $index = 0): string
    {
        return '.im-dialog[data-inertiaui-modal-index="'.$index.'"] .im-modal-content';
    }

    /**
     * Get the selector of the content of a slideover.
     */
    public static function slideoverContentSelector(int $index = 0): string
    {
        return '.im-dialog[data-inertiaui-modal-index="'.$index.'"] .im-slideover-content';
    }
}
