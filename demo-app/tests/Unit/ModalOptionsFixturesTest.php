<?php

namespace Tests\Unit;

use Closure;
use Illuminate\Filesystem\Filesystem;
use InertiaUI\Modal\ModalConfig;
use InertiaUI\Modal\ModalRole;
use InertiaUI\Modal\ModalScroll;
use InertiaUI\Modal\ModalVisit;
use InertiaUI\Modal\QueryStringArrayFormat;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

/**
 * The options of tests/Fixtures/modal-options.json, which the tests of the
 * inertiaui-modal crate in rust/ build as well, so Laravel PHP and Laravel Rust
 * send visitModal() the same options.
 */
class ModalOptionsFixturesTest extends TestCase
{
    /**
     * The options of each fixture, by its name.
     *
     * @return array<string, Closure(): (ModalConfig|ModalVisit)>
     */
    public static function builders(): array
    {
        return [
            'a config with every frontend default' => fn () => ModalConfig::new(),
            'a modal' => fn () => ModalConfig::new()->modal(),
            'a slideover on the left with its classes' => fn () => ModalConfig::new()
                ->slideover()
                ->left()
                ->maxWidth('3xl')
                ->partClasses(['panel' => 'p-8 bg-white', 'title' => [' text-xl', 'font-bold', 'text-xl', '']])
                ->partClass('description', 'text-sm')
                ->partClass('description', null),
            'a modal that only closes explicitly' => fn () => ModalConfig::new()
                ->modal()
                ->closeButton(false)
                ->closeExplicitly()
                ->closeOnClickOutside(false)
                ->blocking(false)
                ->center(),
            'a modal at the top' => fn () => ModalConfig::new()->top(),
            'a slideover on the right' => fn () => ModalConfig::new()->slideover()->right(),
            'a modal at the bottom' => fn () => ModalConfig::new()->bottom(),
            'a modal with a stack style of its own' => fn () => ModalConfig::new()->modal()->stack('fan'),
            'an alert dialog' => fn () => ModalConfig::new()->role(ModalRole::AlertDialog),
            'a modal with the dialog role that scrolls inside' => fn () => ModalConfig::new()
                ->modal()
                ->role(ModalRole::Dialog)
                ->scroll(ModalScroll::Inside),
            'a slideover that scrolls outside' => fn () => ModalConfig::new()
                ->slideover()
                ->scroll(ModalScroll::Outside),
            'a modal with Escape turned off and focus targets' => fn () => ModalConfig::new()
                ->modal()
                ->closeOnEscape(false)
                ->initialFocus('#email')
                ->finalFocus('[data-row="5"] .edit'),
            'a slideover at the bottom' => fn () => ModalConfig::new()->slideover()->bottom(),
            'a fullscreen modal at the full width' => fn () => ModalConfig::new()
                ->modal()
                ->maxWidth('full')
                ->fullscreen(),
            'a modal that fills the screen below md' => fn () => ModalConfig::new()->fullscreenBelow('md'),
            'a modal that never fills the screen' => fn () => ModalConfig::new()->fullscreenBelow(false),
            'a slideover that does not close on a swipe' => fn () => ModalConfig::new()
                ->slideover()
                ->swipeToClose(false),
            'a modal that shows as a sheet below md' => fn () => ModalConfig::new()->sheetBelow('md'),
            'a modal that never shows as a sheet' => fn () => ModalConfig::new()->sheetBelow(false),
            'a modal that reloads what is beneath it once it closes' => fn () => ModalConfig::new()->reloadOnClose(),
            'a modal that reloads some props beneath it once it closes' => fn () => ModalConfig::new()->reloadOnClose(only: ['invoices', 'total']),
            'a modal that reloads the props beneath it but some once it closes' => fn () => ModalConfig::new()->reloadOnClose(except: ['activity']),
            'a visit with every frontend default' => fn () => ModalVisit::new(),
            'a visit with every option' => fn () => ModalVisit::new()
                ->method('post')
                ->navigate()
                ->replace()
                ->data(['name' => 'Taylor', 'roles' => [1, 2]])
                ->headers(['X-Team' => '7'])
                ->config(ModalConfig::new()
                    ->slideover()
                    ->right()
                    ->stack('dim')
                    ->role(ModalRole::AlertDialog)
                    ->scroll(ModalScroll::Inside))
                ->queryStringArrayFormat(QueryStringArrayFormat::Indices)
                ->progress(delay: 500)
                ->instant(),
            'a visit without a progress bar' => fn () => ModalVisit::new()->progress(false),
            'a visit with empty data and headers' => fn () => ModalVisit::new()->data([])->headers([]),
            'a visit that turns off navigate, replace, and instant' => fn () => ModalVisit::new()
                ->navigate(false)
                ->replace(false)
                ->instant(false)
                ->queryStringArrayFormat(QueryStringArrayFormat::Brackets),
        ];
    }

    public static function fixtures(): iterable
    {
        $fixtures = (new Filesystem)->json(__DIR__.'/../Fixtures/modal-options.json', JSON_THROW_ON_ERROR);

        foreach ($fixtures as $fixture) {
            yield $fixture['name'] => [$fixture];
        }
    }

    #[Test]
    public function every_fixture_has_options()
    {
        $fixtures = array_column(iterator_to_array(static::fixtures(), false), 0);

        $this->assertSame(array_keys(static::builders()), array_column($fixtures, 'name'));
    }

    #[Test]
    #[DataProvider('fixtures')]
    public function it_builds_the_options_of_the_fixture(array $fixture)
    {
        $options = static::builders()[$fixture['name']]();

        $this->assertSame($fixture['options'], $options->toArray());
    }
}
