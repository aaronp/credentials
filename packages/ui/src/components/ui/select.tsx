import * as React from 'react';
import { cn } from '../../lib/utils';

interface SelectProps {
  value: string;
  onValueChange: (value: string) => void;
  children: React.ReactNode;
}

interface SelectContextValue {
  value: string;
  onValueChange: (value: string) => void;
  options: React.ReactNode[];
}

const SelectContext = React.createContext<SelectContextValue | null>(null);

export function Select({ value, onValueChange, children }: SelectProps) {
  // Collect options from SelectContent
  const options: React.ReactNode[] = [];
  React.Children.forEach(children, (child) => {
    if (React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === SelectContent) {
      React.Children.forEach(child.props.children, (item) => {
        options.push(item);
      });
    }
  });

  return <SelectContext.Provider value={{ value, onValueChange, options }}>{children}</SelectContext.Provider>;
}

export function SelectTrigger({ id, className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const context = React.useContext(SelectContext);
  if (!context) throw new Error('SelectTrigger must be used within Select');

  return (
    <select
      id={id}
      value={context.value}
      onChange={(e) => context.onValueChange(e.target.value)}
      className={cn(
        'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      {context.options}
    </select>
  );
}

export function SelectValue() {
  return null; // Not used with native select
}

export function SelectContent(_props: { children?: React.ReactNode }) {
  // Don't render - options are extracted by Select component
  return null;
}

export function SelectItem({ value, children }: any) {
  return <option value={value}>{children}</option>;
}
