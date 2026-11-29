// @vitest-environment jsdom

import * as Blockly from 'blockly';
import {pythonGenerator} from 'blockly/python';
import {beforeAll, describe, expect, it} from 'vitest';

import {features, tkinterFeature} from '../src/features';
import {educationalEnglish} from '../src/i18n/educational-en';

type FlyoutBlock = Blockly.utils.toolbox.BlockInfo & {
  inputs?: Record<string, any>;
};

beforeAll(() => {
  Blockly.setLocale(educationalEnglish);
  features.forEach((feature) => {
    feature.registerBlocks();
    feature.registerPython?.(pythonGenerator);
  });
});

function windowFlyout(windowNames: string[]) {
  const workspace = new Blockly.WorkspaceSvg(new Blockly.Options({}));
  tkinterFeature.registerWorkspace?.(workspace);
  for (const name of windowNames) {
    workspace.getVariableMap().createVariable(name, 'GUI_Window');
  }
  const callback = workspace.getToolboxCategoryCallback('GUI_Windows')!;
  const items = callback(workspace) as Blockly.utils.toolbox.FlyoutItemInfo[];
  const setAsRoot = items.find(
    (item) =>
      item.kind === 'block' &&
      (item as FlyoutBlock).type === 'tkinter_set_window_as_root',
  ) as FlyoutBlock;
  return {workspace, setAsRoot};
}

describe('"set [window] to main window" in the Window flyout', () => {
  it('is empty when there are no windows', () => {
    const {workspace, setAsRoot} = windowFlyout([]);
    expect(setAsRoot).toBeDefined();
    expect(setAsRoot.inputs).toBeUndefined();
    workspace.dispose();
  });

  it('is prefilled with the window when there is exactly one', () => {
    const {workspace, setAsRoot} = windowFlyout(['my_window']);
    const mainWindow = workspace
      .getVariableMap()
      .getVariablesOfType('GUI_Window')[0];
    expect(setAsRoot.inputs?.WINDOW.block.type).toBe(
      'tkinter_variables_get_window',
    );
    expect(setAsRoot.inputs?.WINDOW.block.fields.VAR.id).toBe(
      mainWindow.getId(),
    );

    // Dragging it out makes a real block that generates the right Python.
    // (Built in a headless workspace with the same variable, because the
    // test's WorkspaceSvg isn't rendered.)
    const headless = new Blockly.Workspace();
    headless
      .getVariableMap()
      .createVariable('my_window', 'GUI_Window', mainWindow.getId());
    const block = Blockly.serialization.blocks.append(
      setAsRoot as unknown as Blockly.serialization.blocks.State,
      headless,
    );
    const target = block.getInputTargetBlock('WINDOW');
    expect(target?.type).toBe('tkinter_variables_get_window');
    expect(target?.getField('VAR')?.getText()).toBe('my_window');
    expect(pythonGenerator.workspaceToCode(headless)).toContain(
      'my_window = tkinter.Tk()',
    );
    headless.dispose();
    workspace.dispose();
  });

  it('is empty when there are two or more windows', () => {
    const {workspace, setAsRoot} = windowFlyout(['main', 'popup']);
    expect(setAsRoot.inputs).toBeUndefined();
    workspace.dispose();
  });
});
