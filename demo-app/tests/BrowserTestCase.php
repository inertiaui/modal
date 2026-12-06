<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

/**
 * The test case of the browser tests, which run against a real HTTP server.
 */
abstract class BrowserTestCase extends BaseTestCase
{
    // The server doesn't see the transactions of RefreshDatabase, so the browser tests
    // read the users of the seeding migration instead, and they need the built Vite
    // assets, since Vue or React actually runs in the browser.
    use CreatesApplication;
}
