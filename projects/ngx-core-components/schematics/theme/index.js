function theme(options) {
  return (tree, context) => {
    const primary = (options && options.primaryColor) || '#4f46e5';
    const filePath = (options && options.path) || 'src/styles/ngx-theme-overrides.css';

    const css = `/* Custom theme overrides for ngx-core-components */
:root {
  --ngx-color-primary: ${primary};
  --ngx-font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --ngx-input-radius: 8px;
  --ngx-input-focus-border: ${primary};
  --ngx-dialog-radius: 12px;
  --ngx-popover-radius: 8px;
}

body.dark,
[data-theme='dark'] {
  --ngx-color-primary: ${primary};
  --ngx-surface: #1e293b;
  --ngx-input-bg: #1f2937;
  --ngx-input-text: #f9fafb;
  --ngx-input-border: #374151;
}
`;

    if (tree.exists(filePath)) {
      tree.overwrite(filePath, css);
      context.logger.info(`Updated theme overrides at ${filePath}`);
    } else {
      tree.create(filePath, css);
      context.logger.info(`Created theme overrides at ${filePath}`);
    }

    if (tree.exists('angular.json')) {
      try {
        const angularJson = JSON.parse(tree.read('angular.json').toString('utf-8'));
        const projectName = angularJson.defaultProject || Object.keys(angularJson.projects || {})[0];
        const buildOptions = angularJson.projects?.[projectName]?.architect?.build?.options;
        if (buildOptions) {
          buildOptions.styles = buildOptions.styles || [];
          const exists = buildOptions.styles.some(s => (typeof s === 'string' ? s === filePath : s.input === filePath));
          if (!exists) {
            buildOptions.styles.push(filePath);
            tree.overwrite('angular.json', JSON.stringify(angularJson, null, 2) + '\n');
          }
        }
      } catch (err) {
        context.logger.warn('Could not register theme CSS in angular.json: ' + err.message);
      }
    }

    return tree;
  };
}

module.exports = { theme };
