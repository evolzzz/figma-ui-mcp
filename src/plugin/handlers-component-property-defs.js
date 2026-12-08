// ─── HANDLERS COMPONENT PROPERTIES ───
// Component property definitions and bindings on master components.
// Split out of handlers-tokens.js; concatenated into one scope by
// scripts/build-plugin.js, so these files share globals and do not import.

// Variant children share definitions owned by their component set. Accessing
// componentPropertyDefinitions on the variant itself throws in the real API.
function getComponentPropertyOwner(node) {
  if (node && node.type === "COMPONENT" && node.parent && node.parent.type === "COMPONENT_SET") return node.parent;
  return node;
}

function resolveComponentPropertyName(componentNode, propertyName) {
  var owner = getComponentPropertyOwner(componentNode);
  var definitions = owner && owner.componentPropertyDefinitions;
  if (!definitions) return null;
  if (Object.prototype.hasOwnProperty.call(definitions, propertyName)) return propertyName;
  var matches = Object.keys(definitions).filter(function(key) { return key.split("#")[0] === propertyName; });
  // Duplicate display names are legal in Figma; choosing the first can edit or
  // delete another property's value. Callers can always pass the full #ID key.
  if (matches.length > 1) throw new Error("Ambiguous component property '" + propertyName + "'. Use a full property name: " + matches.join(", "));
  return matches.length ? matches[0] : null;
}

handlers.addComponentProperty = async function(params) {
  var componentId = params.componentId || params.nodeId || params.id;
  var name = params.name || params.propertyName;
  var type = params.type;
  var defaultValue = params.defaultValue;
  var options = params.options || undefined;

  if (!componentId) throw new Error("componentId is required");
  if (!name) throw new Error("name is required");
  if (!type) throw new Error("type is required (TEXT | BOOLEAN | INSTANCE_SWAP)");

  var allowed = ["TEXT", "BOOLEAN", "INSTANCE_SWAP"];
  if (allowed.indexOf(type) === -1) {
    throw new Error("type must be one of TEXT, BOOLEAN, INSTANCE_SWAP — got " + type +
      ". VARIANT properties are managed through component sets, not addComponentProperty.");
  }

  var node = await findNodeByIdAsync(componentId);
  if (!node) throw new Error("Component not found: " + componentId);
  if (node.type !== "COMPONENT" && node.type !== "COMPONENT_SET") {
    throw new Error("addComponentProperty requires a COMPONENT or COMPONENT_SET node, got: " + node.type);
  }
  node = getComponentPropertyOwner(node);

  if (type === "TEXT" && typeof defaultValue !== "string") {
    throw new Error("TEXT properties require a string defaultValue");
  }
  if (type === "BOOLEAN" && typeof defaultValue !== "boolean") {
    throw new Error("BOOLEAN properties require a boolean defaultValue");
  }
  if (type === "INSTANCE_SWAP" && typeof defaultValue !== "string") {
    throw new Error("INSTANCE_SWAP properties require a node ID string as defaultValue " +
      "(e.g. \"123:456\"). NOT a published component key.");
  }

  // BUG: callers sometimes pass a published component key (no \":\") which Figma
  // silently accepts but breaks instance swap. Auto-resolve key → local node ID.
  if (type === "INSTANCE_SWAP" && defaultValue.indexOf(":") === -1) {
    var localComp = null;
    try { localComp = await figma.importComponentByKeyAsync(defaultValue); } catch (e) {}
    if (!localComp) {
      throw new Error("INSTANCE_SWAP defaultValue \"" + defaultValue + "\" looks like a " +
        "published component key, not a node ID. Pass the local component's node ID instead " +
        "(e.g. \"123:456\"). Get it from createComponent(...).id or listComponents().");
    }
    defaultValue = localComp.id;
  }

  var uniqueName = options
    ? node.addComponentProperty(name, type, defaultValue, options)
    : node.addComponentProperty(name, type, defaultValue);

  return {
    componentId: node.id,
    componentName: node.name,
    propertyName: uniqueName,    // e.g. "label#5:0"
    requestedName: name,         // what the caller passed
    type: type,
    defaultValue: defaultValue,
  };
};

// bindComponentPropertyToText — link a TEXT node's `characters` to a TEXT property.
// This is the step that makes auto-layout actually recalculate on instance override.
// The property must already exist on the parent component (call addComponentProperty
// with type="TEXT" first). The bare name ("label") is accepted; we resolve it to
// the fully-qualified "label#id" form Figma requires.
