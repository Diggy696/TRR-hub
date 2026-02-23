'use client';

import * as React from 'react';
import { Check, ChevronsUpDown } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { MemberWithRelations } from '@/lib/types/database';
import { composeName } from '@/lib/utils/nameUtils';

interface MemberComboboxProps {
  members: MemberWithRelations[];
  value: string | null;
  onChange: (id: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export default function MemberCombobox({
  members,
  value,
  onChange,
  placeholder = 'Select member...',
  disabled = false,
}: MemberComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');

  const selectedMember = members.find((m) => m.id === value) ?? null;

  const filtered = React.useMemo(() => {
    if (!search.trim()) return members;
    const lower = search.toLowerCase();
    return members.filter((m) => m.display_name.toLowerCase().includes(lower));
  }, [members, search]);

  const displayValue = selectedMember
    ? composeName(selectedMember.rank?.name ?? '', selectedMember.display_name)
    : placeholder;

  return (
    <Popover open={open} onOpenChange={disabled ? undefined : setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-expanded={open}
          aria-haspopup="listbox"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            padding: '8px 12px',
            background: 'var(--color-mid)',
            border: '1px solid var(--color-dim)',
            color: selectedMember ? 'var(--color-white)' : 'var(--color-fade)',
            fontFamily: 'var(--font-mono)',
            fontSize: '13px',
            cursor: disabled ? 'not-allowed' : 'pointer',
            opacity: disabled ? 0.5 : 1,
            textAlign: 'left',
            borderRadius: 0,
          }}
        >
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {displayValue}
          </span>
          <ChevronsUpDown
            size={14}
            style={{ flexShrink: 0, marginLeft: 8, color: 'var(--color-fade)' }}
          />
        </button>
      </PopoverTrigger>

      <PopoverContent
        style={{
          width: 'var(--radix-popover-trigger-width)',
          padding: 0,
          background: 'var(--color-mid)',
          border: '1px solid var(--color-dim)',
          borderRadius: 0,
        }}
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search by name..."
            value={search}
            onValueChange={setSearch}
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '13px',
              background: 'var(--color-black)',
              color: 'var(--color-white)',
              border: 'none',
              borderBottom: '1px solid var(--color-dim)',
              borderRadius: 0,
              padding: '8px 12px',
            }}
          />
          <CommandList style={{ maxHeight: 240, overflowY: 'auto' }}>
            {filtered.length === 0 ? (
              <CommandEmpty
                style={{
                  padding: '12px 16px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  color: 'var(--color-fade)',
                  textAlign: 'center',
                }}
              >
                No member found. Ask an admin to add them to the roster.
              </CommandEmpty>
            ) : (
              <CommandGroup>
                {filtered.map((member) => {
                  const label = composeName(member.rank?.name ?? '', member.display_name);
                  const isSelected = member.id === value;
                  return (
                    <CommandItem
                      key={member.id}
                      value={member.id}
                      onSelect={() => {
                        onChange(member.id);
                        setOpen(false);
                        setSearch('');
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '8px 12px',
                        cursor: 'pointer',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '13px',
                        color: isSelected ? 'var(--color-white)' : 'var(--color-fade)',
                        background: isSelected ? 'var(--color-dim)' : 'transparent',
                        borderRadius: 0,
                      }}
                    >
                      <Check
                        size={12}
                        style={{
                          flexShrink: 0,
                          opacity: isSelected ? 1 : 0,
                          color: 'var(--color-red)',
                        }}
                      />
                      {label}
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
