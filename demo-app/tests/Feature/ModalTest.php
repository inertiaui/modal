<?php

namespace Tests\Feature;

use App\Http\Middleware\HandleInertiaRequests;
use App\Models\Role;
use Database\Factories\UserFactory;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Inertia\ProvidesInertiaProperties;
use Inertia\RenderContext;
use Inertia\Testing\AssertableInertia;
use InertiaUI\Modal\Modal;
use InertiaUI\Modal\ModalServiceProvider;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

enum ModalPage: string
{
    case EditUser = 'EditUser';
}

class ModalTest extends TestCase
{
    #[Test]
    public function it_renders_a_direct_visit_as_a_page_marked_with_its_base_url()
    {
        $user = UserFactory::new()->create();

        $this->get(route('users.edit', $user))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('EditUser')
                ->where('user.id', $user->id)
                ->has('roles')
                ->where(Modal::PROP, ['baseUrl' => '/users', 'replace' => false])
            )
            ->assertModal('EditUser', '/users');
    }

    #[Test]
    public function it_uses_the_base_url_of_the_open_modal_stack()
    {
        $user = UserFactory::new()->create();

        $this->getJson(route('users.edit', $user), [
            'X-Inertia' => 'true',
            'X-Inertia-Version' => app(HandleInertiaRequests::class)->version(request()),
            Modal::HEADER_MODAL => 'modal-1',
            Modal::HEADER_BASE_URL => url('/visit?page=2'),
        ])
            ->assertOk()
            ->assertJsonPath('component', 'EditUser')
            ->assertJsonPath('props.user.id', $user->id)
            ->assertJsonPath('props.'.Modal::PROP.'.baseUrl', '/visit?page=2');
    }

    #[Test]
    public function it_takes_the_referer_as_the_base_url_without_rendering_it()
    {
        // The Referer of #273 pointed at a Blade route, which the base route subrequest of 3.x couldn't render
        Route::get('/tests/blade-page', fn () => '<p>A page without Inertia</p>')->middleware('web');

        $user = UserFactory::new()->create();

        $this->getJson(route('users.edit', $user), [
            'X-Inertia' => 'true',
            'X-Inertia-Version' => app(HandleInertiaRequests::class)->version(request()),
            'Referer' => url('/tests/blade-page'),
        ])
            ->assertOk()
            ->assertJsonPath('component', 'EditUser')
            ->assertJsonPath('props.'.Modal::PROP.'.baseUrl', '/tests/blade-page');
    }

    #[Test]
    public function it_renders_without_a_base_url_when_none_is_known()
    {
        $this->get(route('roles.create'))
            ->assertOk()
            ->assertModal('CreateRole', null);
    }

    #[Test]
    public function it_accepts_what_inertia_render_accepts()
    {
        Route::get('/tests/enum-modal', fn () => Inertia::modal(ModalPage::EditUser, new Collection([
            'user' => ['id' => 1],
        ]))->replace());

        Route::get('/tests/provider-modal', fn () => Inertia::modal('CreateRole', new class implements ProvidesInertiaProperties
        {
            public function toInertiaProperties(RenderContext $context): iterable
            {
                return ['name' => 'From provider'];
            }
        }));

        $this->get('/tests/enum-modal')
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('EditUser')
                ->where('user.id', 1)
                ->where(Modal::PROP.'.replace', true)
            );

        $this->get('/tests/provider-modal')
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('CreateRole')
                ->where('name', 'From provider')
                ->has(Modal::PROP)
            );
    }

    #[Test]
    public function back_returns_to_the_base_url_of_the_open_modals()
    {
        $user = UserFactory::new()->create();

        $this->from(route('users.edit', $user))
            ->put(route('users.update', $user), [], [Modal::HEADER_BASE_URL => url('/users?page=2')])
            ->assertRedirect('/users?page=2')
            ->assertSessionHasErrors('name');

        $this->from(route('users.edit', $user))
            ->put(route('users.update', $user), [
                'name' => 'Updated',
                'email' => 'updated@example.com',
                'role_id' => Role::first()->id,
            ], [Modal::HEADER_BASE_URL => url('/users')])
            ->assertRedirect('/users');
    }

    #[Test]
    public function back_ignores_a_base_url_on_another_origin()
    {
        $user = UserFactory::new()->create();

        $this->from(route('users.edit', $user))
            ->put(route('users.update', $user), [], [Modal::HEADER_BASE_URL => 'https://evil.test/users'])
            ->assertRedirect(route('users.edit', $user));
    }

    #[Test]
    public function a_redirect_can_close_modals()
    {
        Route::post('/tests/close-modal', fn (Request $request) => back()->closeModal($request->boolean('all')))
            ->middleware('web');

        $this->post('/tests/close-modal')
            ->assertSessionHas('inertia.flash_data', [ModalServiceProvider::FLASH_CLOSE => 'top']);

        $this->post('/tests/close-modal', ['all' => true])
            ->assertSessionHas('inertia.flash_data', [ModalServiceProvider::FLASH_CLOSE => 'all']);
    }
}
