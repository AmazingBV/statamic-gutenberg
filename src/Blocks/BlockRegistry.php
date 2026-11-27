<?php

namespace Amazingbv\StatamicGutenberg\Blocks;

use Amazingbv\StatamicGutenberg\Bard\BardBlockRepository;
use Amazingbv\StatamicGutenberg\CustomBlocks\CustomBlockRepository;

class BlockRegistry
{
    private array $blocks = [];

    public function __construct(
        private CustomBlockRepository $customBlocks,
        private BardBlockRepository $bardBlocks,
    )
    {
        //
    }

    public function block(string $name, array|string|callable $definition): self
    {
        $this->blocks[$name] = is_string($definition)
            ? ['view' => $definition]
            : $definition;

        return $this;
    }

    public function definition(string $name): array|string|callable|null
    {
        return $this->blocks[$name]
            ?? config("statamic-gutenberg.blocks.{$name}")
            ?? ($this->bardBlocks->find($name) ? ['bard_block' => $this->bardBlocks->find($name)] : null)
            ?? ($this->customBlocks->find($name) ? ['custom_block' => $this->customBlocks->find($name)] : null);
    }

    public function allowedBlocks(?array $fieldAllowed = null): array
    {
        $allowed = $fieldAllowed ?? config('statamic-gutenberg.allowed_blocks', []);
        $allowed[] = 'core/block';

        if (in_array('core/tabs', $allowed, true)) {
            array_push($allowed, 'core/tab-list', 'core/tab-panels', 'core/tab-panel', 'core/tab');
        }

        return array_values(array_unique(array_filter([
            ...$allowed,
            ...$this->customBlocks->names(),
            ...$this->customBlocks->dependencyNames(),
            ...$this->bardBlocks->names(),
        ])));
    }

    public function isAllowed(string $name, ?array $fieldAllowed = null): bool
    {
        return in_array($name, $this->allowedBlocks($fieldAllowed), true);
    }
}
