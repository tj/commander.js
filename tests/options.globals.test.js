import { Command, Option } from '../index.js';
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

// Tests around processing of "global" options, defined at a higher command level than the leaf command.
// See also command.positionalOptions.test.js for coverage around cmd.passThroughOptions() and cmd.enablePositionalOptions().

// Options now matched left to right with leaf to root, before Commander 15 it was root to leaf in multiple passes of left to right.

function makeProgramWithGlobalOption(cmdOptions) {
  const program = new Command();
  program
    .option('-g, --global', 'global option')
    .option('-c, --clash-on-root', 'clash option on root');
  const sub = program.command('sub', cmdOptions);
  sub
    .option('-l, --local', 'local option')
    .option('-c, --clash-on-leaf', 'clash option on leaf')
    .option('--required-on-leaf <value>')
    .option('--optional-on-leaf [value]')
    .option('--variadic-on-leaf [value...]')
    .argument('[args...]');
  return { program, sub };
}

describe('handling of global options and subcommands', () => {
  test('when global option used before subcommand then recognised', () => {
    const { program } = makeProgramWithGlobalOption();
    program.parse(['--global', 'sub'], { from: 'user' });
    assert.equal(program.opts().global, true);
  });

  test('when global option used after subcommand then recognised', () => {
    const { program } = makeProgramWithGlobalOption();
    program.parse(['sub', '--global'], { from: 'user' });
    assert.equal(program.opts().global, true);
  });

  test('when clashing option used before subcommand then recognised as root option', () => {
    const { program, sub } = makeProgramWithGlobalOption();
    program.parse(['-c', 'sub'], { from: 'user' });
    assert.equal(program.opts().clashOnRoot, true);
    assert.equal(sub.opts().clashOnLeaf, undefined);
  });

  test('when clashing option used after subcommand then recognised as leaf option', () => {
    const { program, sub } = makeProgramWithGlobalOption();
    program.parse(['sub', '-c'], { from: 'user' });
    assert.equal(program.opts().clashOnRoot, undefined);
    assert.equal(sub.opts().clashOnLeaf, true);
  });

  test('when global option after leaf option with required value then consumed by leaf option', () => {
    const { program, sub } = makeProgramWithGlobalOption();
    program.parse(['sub', '--required-on-leaf', '--global', 'ARG'], {
      from: 'user',
    });
    assert.equal(sub.opts().requiredOnLeaf, '--global');
    assert.equal(program.opts().global, undefined);
    assert.deepEqual(sub.args, ['ARG']);
  });

  test('when global option and operand after leaf option with optional value then leaf option set to true', () => {
    const { program, sub } = makeProgramWithGlobalOption();
    program.parse(['sub', '--optional-on-leaf', '--global', 'ARG'], {
      from: 'user',
    });
    assert.equal(sub.opts().optionalOnLeaf, true);
    assert.equal(program.opts().global, true);
    assert.deepEqual(sub.args, ['ARG']);
  });

  test('when global option after variadic leaf option then leaf option stops consuming arguments', () => {
    const { program, sub } = makeProgramWithGlobalOption();
    program.parse(
      ['sub', '--variadic-on-leaf', 'VALUE1', 'VALUE2', '--global', 'ARG'],
      {
        from: 'user',
      },
    );
    assert.deepEqual(sub.opts().variadicOnLeaf, ['VALUE1', 'VALUE2']);
    assert.equal(program.opts().global, true);
    assert.deepEqual(sub.args, ['ARG']);
  });

  describe('default command with global option', () => {
    // Not doing everything, but there are some new special cases.

    test('when global used then recognised', () => {
      const { program, sub } = makeProgramWithGlobalOption({ isDefault: true });
      program.parse(['--global'], { from: 'user' });
      assert.equal(program.opts().global, true);
    });

    test('when clashing option used early then recognised as global option', () => {
      // This is a slight surprise, but we don't discover we are using the default subcommand until later in the arguments!
      const { program, sub } = makeProgramWithGlobalOption({ isDefault: true });
      program.parse(['-c'], { from: 'user' });
      assert.equal(program.opts().clashOnRoot, true);
      assert.equal(sub.opts().clashOnLeaf, undefined);
    });

    test('when clashing option used after local option then recognised as local option', () => {
      const { program, sub } = makeProgramWithGlobalOption({ isDefault: true });
      program.parse(['--local', '-c'], { from: 'user' });
      assert.equal(sub.opts().local, true);
      assert.equal(program.opts().clashOnRoot, undefined);
      assert.equal(sub.opts().clashOnLeaf, true);
    });

    test('when clashing option used after operand then recognised as local option', () => {
      const { program, sub } = makeProgramWithGlobalOption({ isDefault: true });
      program.parse(['ARG', '-c'], { from: 'user' });
      assert.equal(program.opts().clashOnRoot, undefined);
      assert.equal(sub.opts().clashOnLeaf, true);
      assert.deepEqual(sub.args, ['ARG']);
    });

    test('when global option and operand after leaf option with optional value then leaf option set to true', () => {
      const { program, sub } = makeProgramWithGlobalOption({ isDefault: true });
      program.parse(['--optional-on-leaf', '--global', 'ARG'], {
        from: 'user',
      });
      assert.equal(sub.opts().optionalOnLeaf, true);
      assert.equal(program.opts().global, true);
      assert.deepEqual(sub.args, ['ARG']);
    });
  });
});
