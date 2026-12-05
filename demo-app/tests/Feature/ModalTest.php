<?php

namespace Tests\Feature;

use App\Http\Middleware\HandleInertiaRequests;
use App\Models\Role;
use Closure;
use Database\Factories\UserFactory;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Inertia\ProvidesInertiaProperties;
use Inertia\RenderContext;
use Inertia\Testing\AssertableInertia;
use InertiaUI\Modal\Modal;
use InertiaUI\Modal\ModalServiceProvider;
use InvalidArgumentException;
use PHPUnit\Framework\Attributes\DataProvider;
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
    public function it_accepts_an_enum_component_with_arrayable_props()
    {
        Route::get('/tests/enum-modal', fn () => Inertia::modal(ModalPage::EditUser, new Collection([
            'user' => ['id' => 1],
        ]))->replace());

        $this->get('/tests/enum-modal')
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('EditUser')
                ->where('user.id', 1)
                ->where(Modal::PROP.'.replace', true)
            );
    }

    #[Test]
    public function it_accepts_props_from_a_provider()
    {
        $props = new class implements ProvidesInertiaProperties
        {
            public function toInertiaProperties(RenderContext $context): iterable
            {
                return ['name' => 'From provider'];
            }
        };

        Route::get('/tests/provider-modal', fn () => Inertia::modal('CreateRole', $props));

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
    public function back_ignores_a_base_url_with_an_empty_host()
    {
        $user = UserFactory::new()->create();

        $this->from(route('users.edit', $user))
            ->put(route('users.update', $user), [], [Modal::HEADER_BASE_URL => '///evil.test/users'])
            ->assertRedirect(route('users.edit', $user));
    }

    public static function closeInstructions(): array
    {
        return [
            'the top modal' => [
                fn () => back()->closeModal(),
                'top',
            ],
            'all modals' => [
                fn () => back()->closeModal(true),
                'all',
            ],
            'one level, the same as the top modal' => [
                fn () => back()->closeModal(levels: 1),
                'top',
            ],
            'two levels' => [
                fn () => back()->closeModal(levels: 2),
                ['levels' => 2],
            ],
            'two levels with a result for the lowest' => [
                fn () => back()->closeModal(levels: 2, result: ['id' => 5]),
                ['levels' => 2, 'result' => ['id' => 5]],
            ],
            'all modals with a result, which ignores the levels' => [
                fn () => back()->closeModal(all: true, levels: 3, result: 'done'),
                ['all' => true, 'result' => 'done'],
            ],
            'an arrayable result' => [
                fn () => back()->closeModal(result: new Collection(['id' => 6])),
                ['levels' => 1, 'result' => ['id' => 6]],
            ],
            'a false result, since only null leaves the result out' => [
                fn () => back()->closeModal(result: false),
                ['levels' => 1, 'result' => false],
            ],
        ];
    }

    #[Test]
    #[DataProvider('closeInstructions')]
    public function a_redirect_can_close_modals(Closure $action, array|string $instruction)
    {
        Route::post('/tests/close-modal', $action)->middleware('web');

        $this->post('/tests/close-modal')
            ->assertRedirect()
            ->assertInertiaFlash(ModalServiceProvider::FLASH_CLOSE, $instruction);
    }

    #[Test]
    public function the_inertia_facade_can_close_modals_from_any_response()
    {
        Route::post('/tests/close-from-action', function () {
            Inertia::closeModal(levels: 3, result: ['saved' => true]);

            return back()->with('message', 'Saved');
        })->middleware('web');

        $this->post('/tests/close-from-action')
            ->assertSessionHas('message', 'Saved')
            ->assertInertiaFlash(ModalServiceProvider::FLASH_CLOSE, ['levels' => 3, 'result' => ['saved' => true]]);
    }

    #[Test]
    public function the_inertia_facade_can_close_all_modals()
    {
        Route::post('/tests/close-all-from-action', function () {
            Inertia::closeModal(true);

            return back();
        })->middleware('web');

        $this->post('/tests/close-all-from-action')
            ->assertInertiaFlash(ModalServiceProvider::FLASH_CLOSE, 'all');
    }

    #[Test]
    public function closing_modals_needs_at_least_one_level()
    {
        $this->expectException(InvalidArgumentException::class);

        back()->closeModal(levels: 0);
    }
}
