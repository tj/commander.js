import { useColor } from '../lib/command.js';
import { test, describe, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';

describe('internal useColor environment variable support', () => {
  let holdNoColor = process.env.NO_COLOR;
  let holdForceColor = process.env.FORCE_COLOR;
  let holdCliColorForce = process.env.CLICOLOR_FORCE;

  beforeEach(() => {
    delete process.env.NO_COLOR;
    delete process.env.FORCE_COLOR;
    delete process.env.CLICOLOR_FORCE;
  });

  after(() => {
    if (holdNoColor === undefined) delete process.env.NO_COLOR;
    else process.env.NO_COLOR = holdNoColor;

    if (holdForceColor === undefined) delete process.env.FORCE_COLOR;
    else process.env.FORCE_COLOR = holdForceColor;

    if (holdCliColorForce === undefined) delete process.env.CLICOLOR_FORCE;
    else process.env.CLICOLOR_FORCE = holdCliColorForce;
  });

  test('when no ENV defined then returns undefined', () => {
    assert.equal(useColor(), undefined);
  });

  // https://no-color.org
  //
  //    Command-line software which adds ANSI color to its output by default should check for a NO_COLOR environment variable that,
  //    when present and not an empty string (regardless of its value), prevents the addition of ANSI color.

  test('when NO_COLOR defined then returns false', () => {
    process.env.NO_COLOR = 'non-empty';
    assert.equal(useColor(), false);
  });

  test('when NO_COLOR empty then returns undefined', () => {
    process.env.NO_COLOR = '';
    assert.equal(useColor(), undefined);
  });

  // https://bixense.com/clicolors/ (but we differ on empty value, see below)

  test('when CLICOLOR_FORCE defined then returns true', () => {
    process.env.CLICOLOR_FORCE = '1';
    assert.equal(useColor(), true);
  });

  test('when CLICOLOR_FORCE empty then returns true', () => {
    // Follow Apple usage and test for existence, although bixense.com says to treat empty as unset.
    // macOS ls: https://github.com/apple-oss-distributions/file_cmds/blob/659a8a301e2acf0343f8b8673a154a2ca4d07084/ls/ls.c#L215
    process.env.CLICOLOR_FORCE = '';
    assert.equal(useColor(), true);
  });

  test('when CLICOLOR_FORCE and NO_COLOR defined then returns false', () => {
    // NO_COLOR trumps CLICOLOR_FORCE
    process.env.NO_COLOR = '1';
    process.env.CLICOLOR_FORCE = '1';
    assert.equal(useColor(), false);
  });

  // chalk: https://github.com/chalk/supports-color/blob/c214314a14bcb174b12b3014b2b0a8de375029ae/index.js#L33
  // node: https://github.com/nodejs/node/blob/0a00217a5f67ef4a22384cfc80eb6dd9a917fdc1/lib/internal/tty.js#L109
  // https://force-color.org Page created in 2023. Note, does not match chalk and node.
  //
  // Chalk ignores anything except for ints,true,false,empty values. Empty is treated as true.
  // Node looks for 0,1,2,3,true,empty. Empty string is treated as true, and unexpected values as false.
  // Check 0,1,2,3,true,false,empty. We match Chalk and node behaviour except for empty.
  // We ignore empty string, as per force-color.org.
  // We treat unexpected strings as true, as per force-color.org.

  describe('FORCE_COLOR environment variable tests', () => {
    const testCases = [
      ['true', true],
      ['false', false],
      ['0', false],
      ['1', true],
      ['2', true],
      ['3', true],
      ['', undefined],
      ['some string', true],
    ];
    for (const [value, result] of testCases) {
      test(`when FORCE_COLOR=${value} then returns ${result}`, () => {
        process.env.FORCE_COLOR = value;
        assert.equal(useColor(), result);
      });
    }
  });
});
