.PHONY: install dev build test typecheck

install:
	bun install

dev: install
	bun run dev

test:
	bun test

typecheck:
	bunx tsc --noEmit

build: install
	bun run build
