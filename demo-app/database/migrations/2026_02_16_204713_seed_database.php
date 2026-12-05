<?php

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // The browser tests read the seeded users, and migrate:fresh --seed seeds the
        // database as well, so we will only seed a database without any users.
        if (User::count() === 0) {
            (new DatabaseSeeder)->run();
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        //
    }
};
