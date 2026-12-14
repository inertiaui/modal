<?php

namespace Tests\Unit;

use InertiaUI\Modal\ModalConfig;
use InertiaUI\Modal\ModalPosition;
use InertiaUI\Modal\ModalRole;
use InertiaUI\Modal\ModalScroll;
use InertiaUI\Modal\ModalType;
use InvalidArgumentException;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class ModalConfigTest extends TestCase
{
    #[Test]
    public function it_can_create_a_new_instance()
    {
        $config = ModalConfig::new();

        $this->assertInstanceOf(ModalConfig::class, $config);
        $this->assertSame([
            'type' => null,
            'modal' => false,
            'slideover' => false,
            'closeButton' => null,
            'closeExplicitly' => null,
            'closeOnClickOutside' => null,
            'closeOnEscape' => null,
            'initialFocus' => null,
            'finalFocus' => null,
            'blocking' => null,
            'maxWidth' => null,
            'partClasses' => null,
            'position' => null,
            'stack' => null,
            'role' => null,
            'scroll' => null,
            'fullscreen' => null,
            'fullscreenBelow' => null,
            'swipeToClose' => null,
            'sheetBelow' => null,
            'reloadOnClose' => null,
        ], $config->toArray());
    }

    #[Test]
    public function it_can_set_the_type_to_modal()
    {
        $config = ModalConfig::new()->modal();

        $this->assertSame(ModalType::Modal->value, $config->toArray()['type']);
        $this->assertTrue($config->toArray()['modal']);
        $this->assertFalse($config->toArray()['slideover']);
    }

    #[Test]
    public function it_can_set_the_type_to_slideover()
    {
        $config = ModalConfig::new()->slideover();

        $this->assertSame(ModalType::Slideover->value, $config->toArray()['type']);
        $this->assertFalse($config->toArray()['modal']);
        $this->assertTrue($config->toArray()['slideover']);
    }

    #[Test]
    public function it_can_set_the_stack_style()
    {
        $this->assertSame('dim', ModalConfig::new()->stack('dim')->toArray()['stack']);
        $this->assertNull(ModalConfig::new()->stack('dim')->stack(null)->toArray()['stack']);
    }

    #[Test]
    public function it_can_set_the_role()
    {
        $this->assertSame('alertdialog', ModalConfig::new()->role(ModalRole::AlertDialog)->toArray()['role']);
        $this->assertSame('dialog', ModalConfig::new()->role(ModalRole::Dialog)->toArray()['role']);
        $this->assertNull(ModalConfig::new()->role(ModalRole::AlertDialog)->role(null)->toArray()['role']);
    }

    #[Test]
    public function it_can_set_the_scroll_behavior()
    {
        $this->assertSame('inside', ModalConfig::new()->scroll(ModalScroll::Inside)->toArray()['scroll']);
        $this->assertSame('outside', ModalConfig::new()->scroll(ModalScroll::Outside)->toArray()['scroll']);
        $this->assertNull(ModalConfig::new()->scroll(ModalScroll::Inside)->scroll(null)->toArray()['scroll']);
    }

    #[Test]
    public function it_can_configure_the_close_button()
    {
        $config = ModalConfig::new()->closeButton();

        $this->assertTrue($config->toArray()['closeButton']);

        $config = ModalConfig::new()->closeButton(false);

        $this->assertFalse($config->toArray()['closeButton']);
    }

    #[Test]
    public function it_can_configure_the_explicit_closing()
    {
        $config = ModalConfig::new()->closeExplicitly();

        $this->assertTrue($config->toArray()['closeExplicitly']);

        $config = ModalConfig::new()->closeExplicitly(false);

        $this->assertFalse($config->toArray()['closeExplicitly']);
    }

    #[Test]
    public function it_can_configure_closing_on_outside_clicks()
    {
        $config = ModalConfig::new()->closeOnClickOutside(false);

        $this->assertFalse($config->toArray()['closeOnClickOutside']);

        $config = ModalConfig::new()->closeOnClickOutside();

        $this->assertTrue($config->toArray()['closeOnClickOutside']);
    }

    #[Test]
    public function it_can_configure_blocking()
    {
        $config = ModalConfig::new()->blocking(false);

        $this->assertFalse($config->toArray()['blocking']);

        $config = ModalConfig::new()->blocking();

        $this->assertTrue($config->toArray()['blocking']);
    }

    #[Test]
    public function it_can_configure_closing_on_escape()
    {
        $this->assertFalse(ModalConfig::new()->closeOnEscape(false)->toArray()['closeOnEscape']);
        $this->assertTrue(ModalConfig::new()->closeOnEscape()->toArray()['closeOnEscape']);
        $this->assertNull(ModalConfig::new()->closeOnClickOutside(false)->toArray()['closeOnEscape']);
    }

    #[Test]
    public function it_can_set_the_initial_focus_selector()
    {
        $config = ModalConfig::new()->initialFocus('#email');

        $this->assertSame('#email', $config->toArray()['initialFocus']);
        $this->assertNull($config->initialFocus(null)->toArray()['initialFocus']);
    }

    #[Test]
    public function it_can_set_the_final_focus_selector()
    {
        $config = ModalConfig::new()->finalFocus('[data-row="5"] .edit');

        $this->assertSame('[data-row="5"] .edit', $config->toArray()['finalFocus']);
        $this->assertNull($config->finalFocus(null)->toArray()['finalFocus']);
    }

    #[Test]
    #[DataProvider('validMaxWidthProvider')]
    public function it_can_set_a_max_width(string $width)
    {
        $config = ModalConfig::new()->maxWidth($width);

        $this->assertSame($width, $config->toArray()['maxWidth']);
    }

    public static function validMaxWidthProvider(): array
    {
        return [
            'sm width' => ['sm'],
            'md width' => ['md'],
            'lg width' => ['lg'],
            'xl width' => ['xl'],
            '2xl width' => ['2xl'],
            '3xl width' => ['3xl'],
            '4xl width' => ['4xl'],
            '5xl width' => ['5xl'],
            '6xl width' => ['6xl'],
            '7xl width' => ['7xl'],
            'full width' => ['full'],
        ];
    }

    #[Test]
    public function it_throws_an_exception_for_invalid_max_width()
    {
        $this->expectException(InvalidArgumentException::class);

        ModalConfig::new()->maxWidth('invalid');
    }

    #[Test]
    public function it_can_fill_the_screen()
    {
        $this->assertTrue(ModalConfig::new()->fullscreen()->toArray()['fullscreen']);
        $this->assertFalse(ModalConfig::new()->fullscreen(false)->toArray()['fullscreen']);
        $this->assertNull(ModalConfig::new()->fullscreen()->fullscreen(null)->toArray()['fullscreen']);
    }

    #[Test]
    #[DataProvider('validBreakpointProvider')]
    public function it_can_fill_the_screen_below_a_breakpoint(string|false|null $breakpoint)
    {
        $this->assertSame($breakpoint, ModalConfig::new()->fullscreenBelow($breakpoint)->toArray()['fullscreenBelow']);
    }

    public static function validBreakpointProvider(): array
    {
        return [
            'sm breakpoint' => ['sm'],
            'md breakpoint' => ['md'],
            'lg breakpoint' => ['lg'],
            'xl breakpoint' => ['xl'],
            '2xl breakpoint' => ['2xl'],
            'never' => [false],
            'the default' => [null],
        ];
    }

    #[Test]
    public function it_throws_an_exception_for_an_invalid_breakpoint()
    {
        $this->expectException(InvalidArgumentException::class);

        ModalConfig::new()->fullscreenBelow('3xl');
    }

    #[Test]
    public function it_can_close_on_a_swipe()
    {
        $this->assertTrue(ModalConfig::new()->swipeToClose()->toArray()['swipeToClose']);
        $this->assertFalse(ModalConfig::new()->swipeToClose(false)->toArray()['swipeToClose']);
        $this->assertNull(ModalConfig::new()->swipeToClose()->swipeToClose(null)->toArray()['swipeToClose']);
    }

    #[Test]
    public function it_can_reload_what_is_beneath_the_modal_once_it_closes()
    {
        $this->assertTrue(ModalConfig::new()->reloadOnClose()->toArray()['reloadOnClose']);
        $this->assertFalse(ModalConfig::new()->reloadOnClose(false)->toArray()['reloadOnClose']);
        $this->assertFalse(ModalConfig::new()->reloadOnClose(false, only: ['invoices'])->toArray()['reloadOnClose']);
        $this->assertNull(ModalConfig::new()->reloadOnClose()->reloadOnClose(null)->toArray()['reloadOnClose']);
        $this->assertSame(
            ['only' => ['invoices'], 'except' => ['activity']],
            ModalConfig::new()->reloadOnClose(only: ['invoices'], except: ['activity'])->toArray()['reloadOnClose'],
        );
    }

    #[Test]
    #[DataProvider('validBreakpointProvider')]
    public function it_can_show_as_a_sheet_below_a_breakpoint(string|false|null $breakpoint)
    {
        $this->assertSame($breakpoint, ModalConfig::new()->sheetBelow($breakpoint)->toArray()['sheetBelow']);
    }

    #[Test]
    public function it_throws_an_exception_for_an_invalid_sheet_breakpoint()
    {
        $this->expectException(InvalidArgumentException::class);

        ModalConfig::new()->sheetBelow('3xl');
    }

    #[Test]
    public function it_can_set_the_classes_of_the_parts()
    {
        $config = ModalConfig::new()
            ->partClasses(['panel' => ' p-4 ', 'title' => ['text-xl', ' font-bold', 'text-xl', '']])
            ->partClasses(['panel' => 'p-6', 'footer' => 'justify-between'])
            ->partClass('body', 'px-2');

        $this->assertSame([
            'panel' => 'p-6',
            'title' => 'text-xl font-bold',
            'footer' => 'justify-between',
            'body' => 'px-2',
        ], $config->toArray()['partClasses']);
    }

    #[Test]
    public function it_removes_the_classes_of_a_part_with_null_or_an_empty_value()
    {
        $config = ModalConfig::new()
            ->partClasses(['panel' => 'p-6', 'title' => 'text-xl', 'body' => 'px-2'])
            ->partClasses(['panel' => null, 'title' => ''])
            ->partClass('body', [' ']);

        $this->assertNull($config->toArray()['partClasses']);
    }

    #[Test]
    public function it_can_set_the_position()
    {
        $config = ModalConfig::new()->position(ModalPosition::Center);

        $this->assertSame(ModalPosition::Center->value, $config->toArray()['position']);
    }

    #[Test]
    #[DataProvider('positionMethodsProvider')]
    public function it_can_set_a_predefined_position(string $method, ModalPosition $expectedPosition)
    {
        $config = ModalConfig::new()->$method();

        $this->assertSame($expectedPosition->value, $config->toArray()['position']);
    }

    public static function positionMethodsProvider(): array
    {
        return [
            'bottom position' => ['bottom', ModalPosition::Bottom],
            'center position' => ['center', ModalPosition::Center],
            'left position' => ['left', ModalPosition::Left],
            'right position' => ['right', ModalPosition::Right],
            'top position' => ['top', ModalPosition::Top],
        ];
    }

    #[Test]
    public function it_can_position_a_slideover_at_the_top_or_bottom()
    {
        $top = ModalConfig::new()->slideover()->top()->toArray();
        $bottom = ModalConfig::new()->slideover()->position(ModalPosition::Bottom)->toArray();

        $this->assertSame(['slideover', 'top'], [$top['type'], $top['position']]);
        $this->assertSame(['slideover', 'bottom'], [$bottom['type'], $bottom['position']]);
    }

    #[Test]
    public function it_can_chain_multiple_configurations()
    {
        $config = ModalConfig::new()
            ->modal()
            ->closeButton()
            ->maxWidth('2xl')
            ->partClass('panel', 'p-4 bg-white')
            ->center()
            ->stack('hide')
            ->role(ModalRole::AlertDialog)
            ->scroll(ModalScroll::Inside)
            ->fullscreen()
            ->fullscreenBelow('md')
            ->swipeToClose(false)
            ->sheetBelow('sm');

        $this->assertSame([
            'type' => ModalType::Modal->value,
            'modal' => true,
            'slideover' => false,
            'closeButton' => true,
            'closeExplicitly' => null,
            'closeOnClickOutside' => null,
            'closeOnEscape' => null,
            'initialFocus' => null,
            'finalFocus' => null,
            'blocking' => null,
            'maxWidth' => '2xl',
            'partClasses' => ['panel' => 'p-4 bg-white'],
            'position' => ModalPosition::Center->value,
            'stack' => 'hide',
            'role' => 'alertdialog',
            'scroll' => 'inside',
            'fullscreen' => true,
            'fullscreenBelow' => 'md',
            'swipeToClose' => false,
            'sheetBelow' => 'sm',
            'reloadOnClose' => null,
        ], $config->toArray());
    }
}
