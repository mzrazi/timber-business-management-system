import { describe, expect, it, vi } from 'vitest';
import { isValidElement, type ReactElement, type ReactNode } from 'react';
import AddInventoryPage from '@/app/(dashboard)/inventory/add/page';

const hooks = vi.hoisted(() => ({ values: [] as unknown[], cursor: 0 }));
vi.mock('react', async importOriginal => {
  const actual = await importOriginal<typeof import('react')>();
  return {
    ...actual,
    useState: (initial: unknown) => {
      const index = hooks.cursor++;
      if (!(index in hooks.values)) hooks.values[index] = typeof initial === 'function' ? initial() : initial;
      return [hooks.values[index], (value: unknown) => { hooks.values[index] = value; }];
    },
    useMemo: (calculate: () => unknown) => calculate(),
  };
});
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

type FieldProps = {
  label?: string;
  value?: string;
  step?: string;
  children?: ReactNode;
  onChange?: (event: { target: { value: string } }) => void;
  onClick?: () => void;
};

function findElement(node: ReactNode, matches: (props: FieldProps) => boolean): ReactElement<FieldProps> | undefined {
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findElement(child, matches);
      if (found) return found;
    }
  } else if (isValidElement<FieldProps>(node)) {
    if (matches(node.props)) return node;
    return findElement(node.props.children, matches);
  }
}

function renderForm() {
  hooks.cursor = 0;
  return AddInventoryPage();
}

function field(tree: ReactNode, label: string) {
  const result = findElement(tree, props => props.label === label);
  if (!result) throw new Error('Field missing: ' + label);
  return result.props;
}

describe('stock entry form', () => {
  it('accepts the default dimensions and retains a custom SKU when thickness changes', () => {
    hooks.values = [];
    let tree = renderForm();
    expect(field(tree, 'Thickness (Inches)')).toMatchObject({ value: '2.5', step: 'any' });
    expect(field(tree, 'Width (Inches)')).toMatchObject({ value: '4.0', step: 'any' });
    field(tree, 'Item Code / SKU').onChange!({ target: { value: 'DEMO-TEST-001' } });
    tree = renderForm();
    field(tree, 'Thickness (Inches)').onChange!({ target: { value: '2.6' } });
    tree = renderForm();
    expect(field(tree, 'Item Code / SKU').value).toBe('DEMO-TEST-001');
    const regenerate = findElement(tree, props => props.children === 'Regenerate SKU');
    expect(regenerate).toBeDefined();
    regenerate!.props.onClick!();
    tree = renderForm();
    expect(field(tree, 'Item Code / SKU').value).toBe('CT-TEA-2.6x4x10');
  });
});
