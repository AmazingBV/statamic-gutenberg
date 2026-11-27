import React, { useMemo } from 'react';
import { InspectorControls, store as blockEditorStore, useBlockProps } from '@wordpress/block-editor';
import { PanelBody, Placeholder, SelectControl } from '@wordpress/components';
import { useSelect } from '@wordpress/data';
import { __ } from '@wordpress/i18n';

const title = __('Table of Contents');
const levels = [{ label: __('All levels'), value: '' }, ...Array.from({ length: 6 }, (_, index) => ({
    label: `H${index + 1}`,
    value: String(index + 1),
}))];

function collectHeadings(blocks, maxLevel, headings = []) {
    for (const block of blocks) {
        if (block.name === 'core/heading' && block.isValid !== false) {
            const { level = 2, content } = block.attributes;

            if ((! maxLevel || level <= maxLevel) && content) {
                const label = document.createElement('template');
                label.innerHTML = String(content);
                label.content.querySelectorAll('annotation, sup[data-fn]').forEach((element) => element.remove());
                label.content.querySelectorAll('br').forEach((element) => element.replaceWith(' '));

                const text = label.content.textContent.trim();

                if (text) {
                    headings.push({ level, text, id: block.clientId, children: [] });
                }
            }
        }

        collectHeadings(block.innerBlocks ?? [], maxLevel, headings);
    }

    return headings;
}

function headingOutline(blocks, maxLevel) {
    const roots = [];
    const ancestors = [];

    for (const heading of collectHeadings(blocks, maxLevel)) {
        while (ancestors.length && ancestors.at(-1).level >= heading.level) {
            ancestors.pop();
        }

        (ancestors.at(-1)?.children ?? roots).push(heading);
        ancestors.push(heading);
    }

    return roots;
}

function Outline({ headings, ordered }) {
    const List = ordered ? 'ol' : 'ul';

    return (
        <List>
            {headings.map(({ id, text, children }) => (
                <li key={id}>
                    <span className="wp-block-table-of-contents__entry">{text}</span>
                    {children.length > 0 && <Outline headings={children} ordered={ordered} />}
                </li>
            ))}
        </List>
    );
}

export function TableOfContentsEdit({ attributes, setAttributes }) {
    const { maxLevel, ordered = true } = attributes;
    const blocks = useSelect((select) => select(blockEditorStore).getBlocks(), []);
    const outline = useMemo(() => headingOutline(blocks, maxLevel), [blocks, maxLevel]);
    const props = useBlockProps();

    return (
        <>
            <InspectorControls>
                <PanelBody title={__('Settings')}>
                    <SelectControl
                        label={__('Include headings down to level')}
                        value={maxLevel ? String(maxLevel) : ''}
                        options={levels}
                        onChange={(value) => setAttributes({ maxLevel: value ? Number(value) : undefined })}
                    />
                    <SelectControl
                        label={__('List style')}
                        value={ordered ? 'ordered' : 'unordered'}
                        options={[
                            { label: __('Numbered'), value: 'ordered' },
                            { label: __('Bulleted'), value: 'unordered' },
                        ]}
                        onChange={(value) => setAttributes({ ordered: value === 'ordered' })}
                    />
                </PanelBody>
            </InspectorControls>
            <nav {...props} aria-label={attributes.ariaLabel || title}>
                {outline.length > 0
                    ? <Outline headings={outline} ordered={ordered} />
                    : <Placeholder label={title} instructions={__('Add Heading blocks to build the table of contents.')} />}
            </nav>
        </>
    );
}
