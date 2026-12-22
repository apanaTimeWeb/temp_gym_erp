// RESPONSIBILITY: Module-local responsive table adapter preserving semantic desktop tables and mobile card-stack layouts.
'use client';

import { Children, cloneElement, isValidElement } from 'react';
import type { ReactElement, ReactNode } from 'react';

type TableElement = ReactElement<{
  className?: string;
  colSpan?: number;
  children?: ReactNode;
  'data-label'?: string;
  'data-mobile-primary'?: string;
  'data-mobile-status'?: string;
  'data-mobile-actions'?: string;
}>;

export interface ManagerAttendanceTrackingResponsiveTableProps {
  labels: readonly string[];
  children: TableElement;
  className?: string;
  mobilePattern?: 'card-stack' | 'horizontal-scroll';
}

function appendClass(existing: unknown, extra: string): string {
  return `${typeof existing === 'string' ? existing : ''} ${extra}`.trim();
}

/**
 * @description Adapts the Attendance semantic table into labelled mobile cards on <768px viewports with zero cross-module coupling.
 * @edge-case Colspan empty/loading rows do not receive synthetic mobile field labels.
 */
export default function ManagerAttendanceTrackingResponsiveTable({
  labels,
  children,
  className = '',
  mobilePattern = 'card-stack',
}: ManagerAttendanceTrackingResponsiveTableProps) {
  const isCardStack = mobilePattern === 'card-stack';
  const table = Children.only(children) as TableElement;
  if (table.type !== 'table') {
    throw new Error('ManagerAttendanceTrackingResponsiveTable expects a table element as its only child.');
  }

  const primaryCellIndex = labels.findIndex((label) => Boolean(label));

  const transformRow = (row: ReactElement): ReactElement => {
    const rowChildren = Children.toArray((row.props as { children?: ReactNode }).children);
    let cellIndex = 0;
    const transformedCells = rowChildren.map((cell) => {
      if (!isValidElement(cell) || cell.type !== 'td') return cell;
      const currentCellIndex = cellIndex;
      const cellProps = cell.props as Record<string, unknown>;
      const hasColSpan = typeof cellProps.colSpan === 'number' && cellProps.colSpan > 1;
      const label = hasColSpan || !isCardStack ? '' : labels[cellIndex] ?? '';
      cellIndex += typeof cellProps.colSpan === 'number' ? Math.max(1, cellProps.colSpan) : 1;
      const lastCellIndex = labels.length - 1;
      const mobileAttrs = {
        ...(currentCellIndex === primaryCellIndex && label ? { 'data-mobile-primary': 'true' } : {}),
        ...(currentCellIndex === 2 && label ? { 'data-mobile-status': 'true' } : {}),
        ...(currentCellIndex === lastCellIndex && label ? { 'data-mobile-actions': 'true' } : {}),
      };
      const hasExistingPadding = typeof cellProps.className === 'string' && /\b(px-|p-)/.test(cellProps.className);
      const defaultDesktopPadding = hasExistingPadding ? '' : 'md:px-4 md:py-3.5';
      const mobileCellClass = !isCardStack
        ? ''
        : `cardStackCell max-md:flex max-md:items-start max-md:justify-between max-md:gap-2 max-md:border-b max-md:border-border max-md:px-3 max-md:py-2 max-md:text-end max-md:last:border-b-0 md:table-cell md:align-middle md:border-0 ${defaultDesktopPadding} md:text-start`.trim();
      const originalChildren = cellProps.children as ReactNode;
      return cloneElement(cell as TableElement, {
        'data-label': label || undefined,
        ...(isCardStack ? mobileAttrs : {}),
        className: appendClass(cellProps.className, mobileCellClass),
        children: (
          <>
            {label ? <span className="sr-only md:hidden">{label}</span> : null}
            {originalChildren}
          </>
        ),
      });
    });

    return cloneElement(row as TableElement, {
      className: appendClass(
        (row.props as Record<string, unknown>).className,
        isCardStack
          ? 'cardStackRow max-md:mb-3 max-md:rounded-xl max-md:border max-md:border-border max-md:bg-card max-md:p-2 max-md:shadow-card md:table-row md:mb-0 md:rounded-none md:border-0 md:bg-transparent md:p-0 md:shadow-none'
          : '',
      ),
      children: transformedCells,
    });
  };

  const transformRows = (node: ReactNode): ReactNode =>
    Children.map(node, (child) => {
      if (!isValidElement(child)) return child;
      if (child.type === 'tr') return transformRow(child);
      const props = child.props as Record<string, unknown>;
      if (props.children) {
        return cloneElement(child as TableElement, { children: transformRows(props.children as ReactNode) });
      }
      return child;
    });

  const transformedTableChildren = Children.map((table.props as { children?: ReactNode }).children, (section) => {
    if (!isValidElement(section)) return section;
    const props = section.props as Record<string, unknown>;
    if (section.type === 'thead') {
      return isCardStack
        ? cloneElement(section as TableElement, {
            className: appendClass(props.className, 'visuallyHiddenHeader max-md:hidden md:table-header-group'),
          })
        : section;
    }
    if (section.type === 'tbody' || section.type === 'tfoot') {
      return cloneElement(section as TableElement, {
        className: appendClass(
          props.className,
          isCardStack ? (section.type === 'tfoot' ? 'cardStackFooter md:table-footer-group' : 'cardStackBody md:table-row-group') : '',
        ),
        children: transformRows(props.children as ReactNode),
      });
    }
    return section;
  });

  return (
    <div
      className={`relative w-full min-w-0 max-w-full overflow-x-auto ${className}`.trim()}
      data-manager-responsive-table="true"
      data-mobile-pattern={mobilePattern}
    >
      {cloneElement(table, {
        className: appendClass(
          (table.props as Record<string, unknown>).className,
          isCardStack ? 'cardStackTable w-full md:table' : 'horizontalScrollTable md:min-w-full',
        ),
        children: transformedTableChildren,
      })}
    </div>
  );
}
