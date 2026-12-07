<?php

namespace Tests\Feature;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\URL;
use InertiaUI\Modal\Modal;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class ResolveBaseUrlTest extends TestCase
{
    protected Modal $modal;

    protected function setUp(): void
    {
        parent::setUp();

        URL::forceRootUrl('http://localhost');

        $this->modal = new Modal('TestComponent');
    }

    protected function inertiaRequest(string $uri = '/users/1/edit'): Request
    {
        $request = Request::create('http://localhost'.$uri);

        $request->headers->set('X-Inertia', 'true');

        return $request;
    }

    #[Test]
    public function it_prefers_the_header_over_every_other_source()
    {
        $this->modal->baseUrl('/configured');

        $request = $this->inertiaRequest();

        $request->headers->set(Modal::HEADER_BASE_URL, 'http://localhost/from-header?filter[name]=a b&page=2#top');
        $request->headers->set('referer', 'http://localhost/from-referer');

        $this->assertSame('/from-header?filter[name]=a b&page=2', $this->modal->resolveBaseUrl($request));
    }

    #[Test]
    public function it_uses_the_referer_of_inertia_requests()
    {
        $this->modal->baseUrl('/configured');

        $request = $this->inertiaRequest();

        $request->headers->set('referer', 'http://localhost/dashboard');

        $this->assertSame('/dashboard', $this->modal->resolveBaseUrl($request));
    }

    #[Test]
    public function it_ignores_the_referer_of_direct_visits()
    {
        $this->modal->baseUrl('/configured');

        $request = Request::create('http://localhost/users/1/edit');

        $request->headers->set('referer', 'http://localhost/dashboard');

        $this->assertSame('/configured', $this->modal->resolveBaseUrl($request));
    }

    public static function crossOriginUrls(): array
    {
        return [
            'a header on another host' => [Modal::HEADER_BASE_URL, 'https://evil.test/phish'],
            'a referer without a scheme on another host' => ['referer', '//evil.test/phish'],
            'a referer on another port' => ['referer', 'http://localhost:8080/dashboard'],
            'a backslash after the first slash' => [Modal::HEADER_BASE_URL, '/\\evil.test/phish'],
            'backslashes instead of slashes' => [Modal::HEADER_BASE_URL, 'http:\\\\evil.test\\phish'],
            'a backslash between two slashes' => [Modal::HEADER_BASE_URL, '/\\/evil.test'],
            'a header with an empty host' => [Modal::HEADER_BASE_URL, '///evil.test/phish'],
            'a referer with an empty host' => ['referer', '///evil.test/phish'],
        ];
    }

    #[Test]
    #[DataProvider('crossOriginUrls')]
    public function it_ignores_urls_from_the_browser_on_another_origin(string $header, string $url)
    {
        $this->modal->baseUrl('/configured');

        $request = $this->inertiaRequest();

        $request->headers->set($header, $url);

        $this->assertSame('/configured', $this->modal->resolveBaseUrl($request));
    }

    #[Test]
    public function it_treats_the_default_port_as_the_same_origin()
    {
        $request = $this->inertiaRequest();

        $request->headers->set(Modal::HEADER_BASE_URL, '//localhost:80/dashboard');

        $this->assertSame('/dashboard', $this->modal->resolveBaseUrl($request));
    }

    #[Test]
    public function it_compares_hosts_without_regard_to_case()
    {
        $request = $this->inertiaRequest();

        $request->headers->set(Modal::HEADER_BASE_URL, '//LocalHost/dashboard');

        $this->assertSame('/dashboard', $this->modal->resolveBaseUrl($request));
    }

    #[Test]
    public function it_skips_urls_that_point_to_the_modal_itself()
    {
        $this->modal->baseUrl('/users');

        $request = $this->inertiaRequest('/users/1/edit/');

        $request->headers->set(Modal::HEADER_BASE_URL, 'http://localhost/users/1/edit');
        $request->headers->set('referer', '/users/1/edit?tab=roles#section');

        $this->assertSame('/users', $this->modal->resolveBaseUrl($request));
    }

    #[Test]
    public function it_decodes_paths_when_comparing_them()
    {
        $request = $this->inertiaRequest('/users/John%20Doe/edit');

        $request->headers->set('referer', 'http://localhost/users/John%20Doe/edit');

        $this->assertNull($this->modal->resolveBaseUrl($request));
    }

    #[Test]
    public function it_returns_null_without_any_source()
    {
        $this->assertNull($this->modal->resolveBaseUrl($this->inertiaRequest()));
    }

    #[Test]
    public function it_keeps_a_configured_base_url_on_another_origin()
    {
        $this->modal->baseUrl('https://example.com/users');

        $this->assertSame('https://example.com/users', $this->modal->resolveBaseUrl($this->inertiaRequest()));
    }

    #[Test]
    public function it_turns_a_named_route_into_a_path()
    {
        $this->modal->baseRoute('users.show', ['user' => 5]);

        $this->assertSame('/users/5', $this->modal->resolveBaseUrl($this->inertiaRequest()));
    }
}
