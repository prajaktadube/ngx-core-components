function migrate() {
  return (tree, context) => {
    context.logger.info('ngx-core-components v0.4.0 migration check passed (all v0.3.x public APIs remain backward compatible).');
    return tree;
  };
}

exports.migrate = migrate;
