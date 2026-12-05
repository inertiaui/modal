<?php

declare(strict_types=1);

namespace InertiaUI\Modal;

use Illuminate\Contracts\Support\Arrayable;

class ModalVisit implements Arrayable
{
    public function __construct(
        protected ?string $method = null,
        protected ?bool $navigate = null,
        protected ?bool $replace = null,
        protected ?array $data = null,
        protected ?array $headers = null,
        protected ?ModalConfig $config = null,
        protected ?QueryStringArrayFormat $queryStringArrayFormat = null,
        protected array|false|null $progress = null,
        protected ?bool $instant = null,
    ) {
        //
    }

    /**
     * Creates a new instance of the modal configuration.
     */
    public static function make(): self
    {
        return new self;
    }

    /**
     * Creates a new instance of the modal configuration.
     */
    public static function new(): self
    {
        return new self;
    }

    /**
     * Sets the HTTP method for the modal visit.
     */
    public function method(?string $method): self
    {
        $this->method = $method;

        return $this;
    }

    /**
     * Configures whether the Base Route / URL feature should be used.
     */
    public function navigate(?bool $navigate = true): self
    {
        $this->navigate = $navigate;

        return $this;
    }

    /**
     * Configures whether the modal replaces the modal it is opened from.
     */
    public function replace(?bool $replace = true): self
    {
        $this->replace = $replace;

        return $this;
    }

    /**
     * Configures whether the modal opens at once with a loading panel, and
     * shows its page once the server responds.
     */
    public function instant(?bool $instant = true): self
    {
        $this->instant = $instant;

        return $this;
    }

    /**
     * Configures the progress bar of the modal visit. It shows once the request
     * takes longer than the delay, in milliseconds.
     */
    public function progress(bool $show = true, ?int $delay = null): self
    {
        $this->progress = match (true) {
            ! $show => false,
            $delay !== null => ['delay' => $delay],
            default => null,
        };

        return $this;
    }

    /**
     * Sets the data to be sent with the modal visit.
     */
    public function data(?array $data): self
    {
        $this->data = blank($data) ? null : $data;

        return $this;
    }

    /**
     * Sets the headers to be sent with the modal visit.
     */
    public function headers(?array $headers): self
    {
        $this->headers = blank($headers) ? null : $headers;

        return $this;
    }

    /**
     * Sets the configuration for the modal visit.
     */
    public function config(ModalConfig|callable|null $config): self
    {
        if (is_callable($config)) {
            $config = tap(ModalConfig::new(), $config);
        }

        $this->config = $config;

        return $this;
    }

    /**
     * Sets the query string array format for the modal visit.
     */
    public function queryStringArrayFormat(?QueryStringArrayFormat $queryStringArrayFormat): self
    {
        $this->queryStringArrayFormat = $queryStringArrayFormat;

        return $this;
    }

    /**
     * Converts the modal visit to an array.
     */
    public function toArray(): array
    {
        return [
            'method' => $this->method,
            'navigate' => $this->navigate,
            'replace' => $this->replace,
            'data' => $this->data,
            'headers' => $this->headers,
            'config' => $this->config?->toArray(),
            'queryStringArrayFormat' => $this->queryStringArrayFormat?->value,
            'progress' => $this->progress,
            'instant' => $this->instant,
        ];
    }
}
