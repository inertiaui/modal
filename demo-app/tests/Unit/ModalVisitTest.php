<?php

namespace Tests\Unit;

use InertiaUI\Modal\ModalConfig;
use InertiaUI\Modal\ModalRole;
use InertiaUI\Modal\ModalScroll;
use InertiaUI\Modal\ModalVisit;
use InertiaUI\Modal\QueryStringArrayFormat;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class ModalVisitTest extends TestCase
{
    #[Test]
    public function it_can_create_a_new_instance()
    {
        $visit = ModalVisit::new();

        $this->assertInstanceOf(ModalVisit::class, $visit);
        $this->assertSame([
            'method' => null,
            'navigate' => null,
            'replace' => null,
            'data' => null,
            'headers' => null,
            'config' => null,
            'queryStringArrayFormat' => null,
            'progress' => null,
            'instant' => null,
        ], $visit->toArray());
    }

    #[Test]
    public function it_can_open_the_modal_at_once()
    {
        $this->assertTrue(ModalVisit::new()->instant()->toArray()['instant']);
        $this->assertFalse(ModalVisit::new()->instant(false)->toArray()['instant']);
        $this->assertNull(ModalVisit::new()->instant()->instant(null)->toArray()['instant']);
    }

    #[Test]
    public function it_can_configure_the_progress_bar()
    {
        $this->assertFalse(ModalVisit::new()->progress(false)->toArray()['progress']);
        $this->assertSame(['delay' => 500], ModalVisit::new()->progress(delay: 500)->toArray()['progress']);
        $this->assertNull(ModalVisit::new()->progress()->toArray()['progress']);
    }

    #[Test]
    #[DataProvider('httpMethodsProvider')]
    public function it_can_set_the_http_method(string $method)
    {
        $visit = ModalVisit::new()->method($method);

        $this->assertSame($method, $visit->toArray()['method']);
    }

    public static function httpMethodsProvider(): array
    {
        return [
            'GET method' => ['GET'],
            'POST method' => ['POST'],
            'PUT method' => ['PUT'],
            'PATCH method' => ['PATCH'],
            'DELETE method' => ['DELETE'],
        ];
    }

    #[Test]
    public function it_can_configure_navigation()
    {
        $visit = ModalVisit::new()->navigate();

        $this->assertTrue($visit->toArray()['navigate']);

        $visit = ModalVisit::new()->navigate(false);

        $this->assertFalse($visit->toArray()['navigate']);
    }

    #[Test]
    public function it_can_set_the_data()
    {
        $data = ['key' => 'value'];
        $visit = ModalVisit::new()->data($data);

        $this->assertSame($data, $visit->toArray()['data']);
    }

    #[Test]
    public function it_sets_the_data_to_null_when_empty()
    {
        $visit = ModalVisit::new()->data([]);

        $this->assertNull($visit->toArray()['data']);
    }

    #[Test]
    public function it_can_set_headers()
    {
        $headers = ['X-Custom' => 'value'];
        $visit = ModalVisit::new()->headers($headers);

        $this->assertSame($headers, $visit->toArray()['headers']);
    }

    #[Test]
    public function it_sets_the_headers_to_null_when_empty()
    {
        $visit = ModalVisit::new()->headers([]);

        $this->assertNull($visit->toArray()['headers']);
    }

    #[Test]
    public function it_can_set_a_modal_config()
    {
        $config = ModalConfig::new()->modal()->maxWidth('2xl');
        $visit = ModalVisit::new()->config($config);

        $this->assertSame($config->toArray(), $visit->toArray()['config']);
    }

    #[Test]
    public function it_can_set_a_modal_config_from_a_callable()
    {
        $visit = ModalVisit::new()->config(function (ModalConfig $config) {
            $config->slideover()
                ->bottom()
                ->maxWidth('3xl')
                ->role(ModalRole::AlertDialog)
                ->scroll(ModalScroll::Outside)
                ->fullscreenBelow('sm');
        });

        $this->assertSame([
            'type' => 'slideover',
            'modal' => false,
            'slideover' => true,
            'closeButton' => null,
            'closeExplicitly' => null,
            'closeOnClickOutside' => null,
            'closeOnEscape' => null,
            'initialFocus' => null,
            'finalFocus' => null,
            'blocking' => null,
            'maxWidth' => '3xl',
            'paddingClasses' => null,
            'panelClasses' => null,
            'position' => 'bottom',
            'stack' => null,
            'role' => 'alertdialog',
            'scroll' => 'outside',
            'fullscreen' => null,
            'fullscreenBelow' => 'sm',
            'swipeToClose' => null,
            'sheetBelow' => null,
        ], $visit->toArray()['config']);
    }

    #[Test]
    public function it_can_set_a_query_string_array_format()
    {
        $format = QueryStringArrayFormat::Brackets;
        $visit = ModalVisit::new()->queryStringArrayFormat($format);

        $this->assertSame($format->value, $visit->toArray()['queryStringArrayFormat']);
    }

    #[Test]
    public function it_can_chain_multiple_configurations()
    {
        $config = ModalConfig::new()->modal();
        $data = ['key' => 'value'];
        $headers = ['X-Custom' => 'header'];

        $visit = ModalVisit::new()
            ->method('POST')
            ->navigate()
            ->data($data)
            ->headers($headers)
            ->config($config)
            ->queryStringArrayFormat(QueryStringArrayFormat::Brackets);

        $this->assertSame([
            'method' => 'POST',
            'navigate' => true,
            'replace' => null,
            'data' => $data,
            'headers' => $headers,
            'config' => $config->toArray(),
            'queryStringArrayFormat' => QueryStringArrayFormat::Brackets->value,
            'progress' => null,
            'instant' => null,
        ], $visit->toArray());
    }
}
