// ─── HANDLERS PROTOTYPE ───
// Prototype interactions, scroll behavior and component swapping.
// Split out of handlers-write.js; concatenated into one scope by
// scripts/build-plugin.js, so these files share globals and do not import.

// Expose the documented prototype operations using the public Figma API.
// These handlers accept reaction data only; they do not evaluate plugin code.
function normalizeReactionAction(action) {
  if (!action || typeof action !== "object" || Array.isArray(action)) throw new Error("Each action must be an object");
  if (action.type !== "NAVIGATE") return action;
  // NAVIGATE is the bridge's documented shorthand; native Figma uses NODE.
  return Object.assign({}, action, { type: "NODE", navigation: "NAVIGATE", transition: action.transition || null, preserveScrollPosition: !!action.preserveScrollPosition });
}

handlers.setReactions = async function(params) {
  var node = await resolveNode(params);
  if (!node || typeof node.setReactionsAsync !== 'function') throw new Error('Target does not support prototype reactions');
  if (!Array.isArray(params.reactions)) throw new Error('reactions must be an array');
  var reactions = params.reactions.map(function(reaction) {
    if (!reaction || typeof reaction !== "object" || Array.isArray(reaction)) throw new Error("Each reaction must be an object");
    var result = Object.assign({}, reaction);
    if (reaction.actions !== undefined) {
      if (!Array.isArray(reaction.actions)) throw new Error("actions must be an array");
      result.actions = reaction.actions.map(normalizeReactionAction);
    }
    // Preserve native single-action reactions instead of replacing them with [].
    if (reaction.action != null) result.action = normalizeReactionAction(reaction.action);
    return result;
  });
  await node.setReactionsAsync(reactions);
  return { id: node.id, name: node.name, count: reactions.length, reactions: node.reactions };
};

handlers.getReactions = async function(params) {
  var node = await resolveNode(params);
  if (!node || !('reactions' in node)) throw new Error('Target does not support prototype reactions');
  return { id: node.id, name: node.name, reactions: node.reactions };
};

handlers.removeReactions = async function(params) {
  // Clearing uses the same capability checks and async setter as replacement.
  var result = await handlers.setReactions(Object.assign({}, params, { reactions: [] }));
  return Object.assign(result, { removed: true });
};

// Match the documented scroll operation on every node exposing Figma's scroll
// properties. Validate the complete request before changing either property.
handlers.setScrollBehavior = async function(params) {
  var node = await resolveNode(params);
  if (!node || (params.overflowDirection !== undefined && !("overflowDirection" in node))) throw new Error("Target does not support scrolling");
  var direction = params.overflowDirection === undefined ? undefined : String(params.overflowDirection).toUpperCase();
  if (direction === "BOTH") direction = "HORIZONTAL_AND_VERTICAL";
  if (direction !== undefined && ["NONE", "HORIZONTAL", "VERTICAL", "HORIZONTAL_AND_VERTICAL"].indexOf(direction) === -1) {
    throw new Error("overflowDirection must be NONE, HORIZONTAL, VERTICAL, or HORIZONTAL_AND_VERTICAL (BOTH)");
  }
  if (params.clipsContent !== undefined && (typeof params.clipsContent !== "boolean" || !("clipsContent" in node))) {
    throw new Error("clipsContent requires a boolean and a clipping-capable target");
  }
  if (direction !== undefined) node.overflowDirection = direction;
  if (params.clipsContent !== undefined) node.clipsContent = params.clipsContent;
  if (params.scrollBehavior !== undefined && "scrollBehavior" in node) node.scrollBehavior = String(params.scrollBehavior).toUpperCase();
  return { id: node.id, name: node.name, overflowDirection: node.overflowDirection, clipsContent: node.clipsContent, scrollBehavior: node.scrollBehavior };
};

// swapComponent — point an instance at a different main component.
// Wraps Figma's InstanceNode.swapComponent(targetComponent).
// Different from INSTANCE_SWAP component properties (which are nested swaps
// inside a main component's slots) — this swaps the instance's own main.
handlers.swapComponent = async function(params) {
  var nodeId = params.id || params.nodeId;
  var componentId = params.componentId || params.targetComponentId;

  if (!nodeId) throw new Error("id is required");
  if (!componentId) throw new Error("componentId is required");

  var instance = await findNodeByIdAsync(nodeId);
  if (!instance) throw new Error("Instance not found: " + nodeId);
  if (instance.type !== "INSTANCE") {
    throw new Error("swapComponent source must be an INSTANCE, got: " + instance.type);
  }

  var target = await findNodeByIdAsync(componentId);
  if (!target) throw new Error("Target component not found: " + componentId);
  if (target.type !== "COMPONENT") {
    throw new Error("swapComponent target must be a COMPONENT, got: " + target.type);
  }

  instance.swapComponent(target);

  return {
    id: instance.id,
    name: instance.name,
    newMainComponentId: target.id,
    newMainComponentName: target.name,
  };
};
