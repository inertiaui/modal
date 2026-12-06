<?php

use InertiaUI\Modal\Tests\CodeStyle\BlankLineBetweenCallAndAssignmentFixer;
use PhpCsFixer\Config;
use PhpCsFixer\Finder;

// Pint cannot load custom fixers, so this configuration runs only the
// rules that Pint lacks. Pint formats everything else in pint.json.
return (new Config)
    ->setFinder(Finder::create()->in([
        __DIR__.'/php',
        __DIR__.'/demo-app/app',
        __DIR__.'/demo-app/config',
        __DIR__.'/demo-app/database',
        __DIR__.'/demo-app/routes',
        __DIR__.'/demo-app/tests',
    ]))
    ->registerCustomFixers([new BlankLineBetweenCallAndAssignmentFixer])
    ->setRules([BlankLineBetweenCallAndAssignmentFixer::NAME => true])
    ->setUsingCache(false);
