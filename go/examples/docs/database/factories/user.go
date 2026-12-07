// Package factories holds the model factories that the docs examples use in tests.
package factories

import (
	"go.laravel.com/factory"

	"app/models"
)

var User = factory.New(func(fake *factory.Faker) models.User {
	return models.User{
		Name:     fake.Name(),
		Email:    fake.Unique().Email(),
		Password: fake.Password(),
	}
})
