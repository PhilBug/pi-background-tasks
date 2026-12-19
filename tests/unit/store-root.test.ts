import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { resolveBgRuntimeRoot } from '../../src/core/store-root.js';
import { resolveReportPath } from '../../src/core/attested-pi-run.js';

void describe('resolveBgRuntimeRoot', () => {
  void it('returns undefined when unset, empty, or whitespace-only', () => {
    assert.equal(resolveBgRuntimeRoot({}), undefined);
    assert.equal(resolveBgRuntimeRoot({ PI_BG_RUNTIME_ROOT: '' }), undefined);
    assert.equal(resolveBgRuntimeRoot({ PI_BG_RUNTIME_ROOT: '   ' }), undefined);
  });

  void it('expands ~ and ~/x via the home directory', () => {
    assert.equal(resolveBgRuntimeRoot({ PI_BG_RUNTIME_ROOT: '~' }), homedir());
    assert.equal(resolveBgRuntimeRoot({ PI_BG_RUNTIME_ROOT: '~/.pi' }), join(homedir(), '.pi'));
  });

  void it('trims and keeps absolute paths', () => {
    const root = process.platform === 'win32' ? 'C:\\pi\\store' : '/var/lib/pi-store';
    assert.equal(resolveBgRuntimeRoot({ PI_BG_RUNTIME_ROOT: `  ${root} ` }), root);
  });

  void it('rejects relative values loudly', () => {
    assert.throws(
      () => resolveBgRuntimeRoot({ PI_BG_RUNTIME_ROOT: 'relative/path' }),
      /PI_BG_RUNTIME_ROOT must be a fully qualified absolute path or start with '~'/,
    );
    assert.throws(
      () => resolveBgRuntimeRoot({ PI_BG_RUNTIME_ROOT: 'x/~/y' }),
      /PI_BG_RUNTIME_ROOT must be a fully qualified absolute path or start with '~'/,
    );
  });

  void it('rejects drive-relative Windows paths and accepts drive-qualified or UNC roots', () => {
    assert.throws(
      () => resolveBgRuntimeRoot({ PI_BG_RUNTIME_ROOT: '\\pi-runtime' }, 'win32'),
      /PI_BG_RUNTIME_ROOT must be a fully qualified absolute path/,
    );
    assert.throws(
      () => resolveBgRuntimeRoot({ PI_BG_RUNTIME_ROOT: '/pi-runtime' }, 'win32'),
      /PI_BG_RUNTIME_ROOT must be a fully qualified absolute path/,
    );
    assert.equal(
      resolveBgRuntimeRoot({ PI_BG_RUNTIME_ROOT: 'C:\\pi-runtime' }, 'win32'),
      'C:\\pi-runtime',
    );
    assert.equal(
      resolveBgRuntimeRoot({ PI_BG_RUNTIME_ROOT: 'D:/pi-runtime' }, 'win32'),
      'D:/pi-runtime',
    );
    assert.equal(
      resolveBgRuntimeRoot({ PI_BG_RUNTIME_ROOT: '\\\\server\\share\\pi-runtime' }, 'win32'),
      '\\\\server\\share\\pi-runtime',
    );
  });
});

void describe('resolveReportPath with relocated task store', () => {
  const cwd = resolve('/tmp/pi-bg-report-path-test-project');

  void it('blocks default .pi/tasks and .git with or without a relocated root', async () => {
    await assert.rejects(
      () => resolveReportPath(cwd, '.pi/tasks/report.md'),
      /cannot target Git metadata or the fixed task store/,
    );
    await assert.rejects(
      () => resolveReportPath(cwd, '.git/report.md'),
      /cannot target Git metadata or the fixed task store/,
    );
  });

  void it('blocks report destinations inside a project-internal PI_BG_RUNTIME_ROOT task store', async () => {
    const internalTasksRoot = join(cwd, 'custom-runtime', 'tasks');
    await assert.rejects(
      () => resolveReportPath(cwd, 'custom-runtime/tasks/report.md', internalTasksRoot),
      /cannot target Git metadata or the configured task store/,
    );
    await assert.rejects(
      () => resolveReportPath(cwd, 'custom-runtime/tasks/nested/report.md', internalTasksRoot),
      /cannot target Git metadata or the configured task store/,
    );
    assert.equal(
      await resolveReportPath(cwd, 'reports/out.md', internalTasksRoot),
      join(cwd, 'reports', 'out.md'),
    );
  });

  void it('allows relative reports inside cwd when PI_BG_RUNTIME_ROOT is external', async () => {
    const externalTasksRoot = resolve('/tmp/pi-bg-external-runtime/tasks');
    assert.equal(
      await resolveReportPath(cwd, 'reports/out.md', externalTasksRoot),
      join(cwd, 'reports', 'out.md'),
    );
    await assert.rejects(
      () => resolveReportPath(cwd, '.pi/tasks/out.md', externalTasksRoot),
      /cannot target Git metadata or the fixed task store/,
    );
  });
});
