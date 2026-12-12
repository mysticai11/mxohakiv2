import os
import re

components_dir = r'C:\Users\singh\Downloads\python git\Haki\src\components'

replacements = [
    # zinc text
    (r'text-zinc-[456]00', 'text-[var(--text-3)]'),
    (r'text-zinc-[23]00', 'text-[var(--text-2)]'),
    (r'text-zinc-[1]00', 'text-[var(--text-1)]'),
    (r'text-zinc-50\b', 'text-[var(--text-1)]'),
    (r'text-zinc-700', 'text-[var(--text-3)]'),
    (r'text-zinc-800', 'text-[var(--text-3)]'),
    (r'placeholder:text-zinc-[456]00', 'placeholder:text-[var(--text-3)]'),
    
    # zinc bg
    (r'bg-zinc-800', 'bg-[var(--surface-input)]'),
    (r'bg-zinc-900', 'bg-[var(--surface-2)]'),
    (r'bg-zinc-[4567]00', 'bg-[var(--text-3)]'),
    
    # border-white
    (r'border-white/\[0\.0[4-9]\]', 'border-[var(--line)]'),
    (r'border-white/\[0\.1[0-9]\]', 'border-[var(--line)]'),
    (r'border-white/10', 'border-[var(--line)]'),
    (r'border-white/15', 'border-[var(--line)]'),
    (r'border-white/20', 'border-[var(--line-strong)]'),
    (r'divide-white/\[0\.0[4-9]\]', 'divide-[var(--line)]'),
    
    # bg-white / bg-[#...]
    (r'bg-white/\[0\.0[4-9]\]', 'bg-[var(--surface-input)]'),
    (r'bg-white/10\b', 'bg-[var(--surface-input)]'),
    (r'hover:border-white/20', 'hover:border-[var(--line-strong)]'),
    (r'hover:border-white/\[0\.14\]', 'hover:border-[var(--line-strong)]'),
    (r'hover:border-white/\[0\.12\]', 'hover:border-[var(--line-strong)]'),
]

total_files = 0
total_changes = 0

for root, _, files in os.walk(components_dir):
    for f in files:
        if f.endswith(('.jsx', '.js')):
            file_path = os.path.join(root, f)
            with open(file_path, 'r', encoding='utf-8') as fl:
                content = fl.read()
            
            orig = content
            for pat, rep in replacements:
                content = re.sub(pat, rep, content)
            
            if content != orig:
                with open(file_path, 'w', encoding='utf-8') as fl:
                    fl.write(content)
                total_files += 1
                print(f"Updated {f}")

print(f"Purge complete: {total_files} files updated in src/components/")
