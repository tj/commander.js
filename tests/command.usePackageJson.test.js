import * as commander from '../index.js';
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import path from 'node:path';

describe('Command.usePackageJson', () => {
  test('when read package.json with bin uses bin for name', () => {
    const fixtureWithBin = path.join(
      import.meta.dirname,
      'fixtures/package-with-bin',
    );
    const program = new commander.Command();
    program.usePackageJson(fixtureWithBin);
    assert.strictEqual(program.name(), 'my-app');
    assert.strictEqual(program.version(), '1.0.0');
    assert.strictEqual(program.description(), 'my description');
  });

  test('when read package.json without bin uses name from package.json', () => {
    const fixtureWithoutBin = path.join(
      import.meta.dirname,
      'fixtures/package-without-bin',
    );
    const program = new commander.Command();
    program.usePackageJson(fixtureWithoutBin);
    assert.strictEqual(program.name(), 'package-name');
    assert.strictEqual(program.version(), '1.0.0');
    assert.strictEqual(program.description(), 'my description');
  });

  test('when passed package.json as object then uses details', () => {
    const objectWithBin = {
      name: 'package-name',
      version: '1.0.0',
      description: 'my description',
      bin: {
        'my-app': 'path/to/executable',
      },
    };
    const program = new commander.Command();
    program.usePackageJson(objectWithBin);
    assert.strictEqual(program.name(), 'my-app');
    assert.strictEqual(program.version(), '1.0.0');
    assert.strictEqual(program.description(), 'my description');
  });

  test('when bin is string then ignored', () => {
    const objectWithBin = {
      name: 'package-name',
      bin: 'path/to/executable',
    };
    const program = new commander.Command();
    program.usePackageJson(objectWithBin);
    assert.strictEqual(program.name(), 'package-name');
  });

  test('when bin has multiple properties then ignored', () => {
    const objectWithBin = {
      name: 'package-name',
      bin: {
        'my-app': 'path/to/executable',
        'my-app-2': 'path/to/executable-2',
      },
    };
    const program = new commander.Command();
    program.usePackageJson(objectWithBin);
    assert.strictEqual(program.name(), 'package-name');
  });

  test('when name has scope then scope stripped from name', () => {
    const objectWithScopedName = {
      name: '@my-scope/my-package',
    };
    const program = new commander.Command();
    program.usePackageJson(objectWithScopedName);
    assert.strictEqual(program.name(), 'my-package');
  });

  test('when name already set and pass name then not overwritten', () => {
    const program = new commander.Command();
    program.name('custom-name');
    program.usePackageJson({ name: 'package-name' });
    assert.strictEqual(program.name(), 'custom-name');
  });

  test('when name already set and pass bin then not overwritten', () => {
    const program = new commander.Command();
    program.name('custom-name');
    program.usePackageJson({ bin: { 'my-app': 'path/to/executable' } });
    assert.strictEqual(program.name(), 'custom-name');
  });

  test('when version already set then not overwritten', () => {
    const program = new commander.Command();
    program.version('2.0.0', '--show-version');
    program.usePackageJson({ version: '1.0.0' });
    assert.strictEqual(program.version(), '2.0.0');
    assert.strictEqual(
      program._findOption('--show-version')?.long,
      '--show-version',
    );
  });

  test('when description already set then not overwritten', () => {
    const program = new commander.Command();
    program.description('custom description');
    program.usePackageJson({ description: 'my description' });
    assert.strictEqual(program.description(), 'custom description');
  });

  test('when pass string URL instead of path then throws', () => {
    const program = new commander.Command();
    assert.throws(() => {
      program.usePackageJson('file://some/path');
    }, /not URL/);
  });

  test('when pass real URL instead of path then throws', () => {
    const program = new commander.Command();
    assert.throws(() => {
      program.usePackageJson(new URL('file://some/path'));
    }, /not URL/);
  });
});
