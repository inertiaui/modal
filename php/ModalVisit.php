<?php

namespace InertiaUI\Modal;

use Illuminate\Contracts\Support\Arrayable;

class ModalVisit implements Arrayable
{
    /**
     * Create a new modal visit instance.
     */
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
     * Create a new modal visit.
     */
    public static function make(): self
    {
        return new self;
    }

    /**
     * Create a new modal visit.
     */
    public static function new(): self
    {
        return new self;
    }

    /**
     * Set the HTTP method of the visit.
     */
    public function method(?string $method): self
    {
        $this->method = $method;

        return $this;
    }

    /**
     * Set whether the modal URL shows in the address bar, with a history entry of its own.
     */
    public function navigate(?bool $navigate = true): self
    {
        $this->navigate = $navigate;

        return $this;
    }

    /**
     * Set whether the modal replaces the modal it is opened from.
     */
    public function replace(?bool $replace = true): self
    {
        $this->replace = $replace;

        return $this;
    }

    /**
     * Set whether the modal opens at once with a loading panel, and shows its page once the server responds.
     */
    public function instant(?bool $instant = true): self
    {
        $this->instant = $instant;

        return $this;
    }

    /**
     * Set whether the visit shows a progress bar, and how many milliseconds it waits before it does.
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
     * Set the data to send with the visit.
     */
    public function data(?array $data): self
    {
        $this->data = blank($data) ? null : $data;

        return $this;
    }

    /**
     * Set the headers to send with the visit.
     */
    public function headers(?array $headers): self
    {
        $this->headers = blank($headers) ? null : $headers;

        return $this;
    }

    /**
     * Set the configuration of the modal, or build one with the given callback.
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
     * Set the format of the arrays in the query string of the visit.
     */
    public function queryStringArrayFormat(?QueryStringArrayFormat $queryStringArrayFormat): self
    {
        $this->queryStringArrayFormat = $queryStringArrayFormat;

        return $this;
    }

    /**
     * Get the instance as an array.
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
