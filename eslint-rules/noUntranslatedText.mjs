// Names written the same in every language.
const BRAND_NAMES = /OnlyFries/g;

// The attributes and component properties whose value a person reads, or hears from a screen reader.
const SHOWN_ATTRIBUTES = new Set([
  "alt",
  "aria-description",
  "aria-label",
  "aria-placeholder",
  "aria-roledescription",
  "aria-valuetext",
  "cancelLabel",
  "closeLabel",
  "confirmLabel",
  "detail",
  "error",
  "hint",
  "label",
  "options",
  "personName",
  "placeholder",
  "question",
  "tag",
  "text",
  "title",
]);

const HIDDEN_ATTRIBUTES = new Set(["className", "data-testid", "key"]);

const COMPARISONS = new Set(["==", "===", "!=", "!==", "in"]);

// Outside the tags, a string is taken for a text when it is written like one. A lower case text with no accent and no
// final punctuation is not seen there.
// "Choice", "Sign-in", "Total (€)", "L'IBAN est requis"
const CAPITALISED_WORD = /^\s*\p{Lu}+[\p{Ll}'’][\p{L}'’-]*(\s|[.!?…:,]|$)/u;
// "A cone", "IBAN manquant"
const CAPITALS_THEN_LOWER_CASE = /^\s*\p{Lu}+\s+\p{Ll}/u;
const ACCENTED_LETTER = /[^\P{L}A-Za-z]/u;
const SENTENCE_END = /\p{L}{2,}\s+\p{L}{2,}.*[.!?…]\s*$/u;

// The drawing of an SVG path: "M0 0q7 6 14 -1z", with the interpolated numbers left out.
const SVG_PATH = /^\s*M[\s\d.,MmLlHhVvQqCcSsTtAaZz-]*$/;
// A name written in code, such as the key code "ArrowUp".
const CODE_NAME = /^\p{Lu}\p{Ll}+\p{Lu}\p{L}*$/u;

const isWrittenAsCode = (text) => SVG_PATH.test(text) || CODE_NAME.test(text);

const hasLetters = (text) => /\p{L}/u.test(text);

const withoutBrandNames = (text) => text.replace(BRAND_NAMES, "");

const looksLikeText = (text) => [CAPITALISED_WORD, CAPITALS_THEN_LOWER_CASE, ACCENTED_LETTER, SENTENCE_END].some((sign) => sign.test(text));

// The node that receives the value of an expression. An expression inside a condition, a `+` or a template passes its
// value on to the node around it.
const findValueHolder = (node) => {
  const { parent } = node;
  const isPassedOn =
    (parent.type === "ConditionalExpression" && node !== parent.test) ||
    parent.type === "LogicalExpression" ||
    (parent.type === "BinaryExpression" && parent.operator === "+") ||
    parent.type === "TemplateLiteral";

  return isPassedOn ? findValueHolder(parent) : parent;
};

const isShownByTag = (node) => {
  const holder = findValueHolder(node);
  if (holder.type === "JSXAttribute") {
    return SHOWN_ATTRIBUTES.has(holder.name.name);
  }

  if (holder.type !== "JSXExpressionContainer") {
    return false;
  }

  const tagOrAttribute = holder.parent;

  return tagOrAttribute.type === "JSXAttribute" ? SHOWN_ATTRIBUTES.has(tagOrAttribute.name.name) : true;
};

const isCodeOnly = (node) => {
  const { parent } = node;
  const isImportPath = parent.source === node;
  const isTypeName = parent.type === "TSLiteralType";
  const isPropertyName = parent.type === "Property" && parent.key === node;
  const isCompared =
    (parent.type === "BinaryExpression" && COMPARISONS.has(parent.operator)) || parent.type === "SwitchCase";

  return isImportPath || isTypeName || isPropertyName || isCompared;
};

// A log line, the message of a created `Error`, a class name, a test id or a key: nobody reads it on the screen.
const isForDevelopersOnly = (ancestor) => {
  if (ancestor.type === "CallExpression") {
    return ancestor.callee.object?.name === "console" || ancestor.callee.type === "Super";
  }

  if (ancestor.type === "NewExpression") {
    return ancestor.callee.name?.endsWith("Error") ?? false;
  }

  return ancestor.type === "JSXAttribute" && HIDDEN_ATTRIBUTES.has(ancestor.name.name);
};

export const noUntranslatedText = {
  meta: {
    type: "problem",
    docs: { description: "The texts shown to a person come from the language files." },
    messages: { untranslated: 'Take this text from the language files (src/locales): "{{text}}"' },
    schema: [],
  },
  create(context) {
    const report = (node, text) => context.report({ node, messageId: "untranslated", data: { text: text.trim() } });

    const checkString = (node, writtenText) => {
      const textWithoutBrandNames = withoutBrandNames(writtenText);
      if (!hasLetters(textWithoutBrandNames)) {
        return;
      }

      if (isShownByTag(node)) {
        report(node, writtenText);
        return;
      }

      const isHidden = isCodeOnly(node) || context.sourceCode.getAncestors(node).some(isForDevelopersOnly);
      if (!isHidden && !isWrittenAsCode(textWithoutBrandNames) && looksLikeText(textWithoutBrandNames)) {
        report(node, writtenText);
      }
    };

    return {
      JSXText(node) {
        const textWithoutBrandNames = withoutBrandNames(node.value);
        if (hasLetters(textWithoutBrandNames)) {
          report(node, node.value);
        }
      },
      Literal(node) {
        // The value of a JSX attribute is a literal too, and is checked here.
        if (typeof node.value === "string") {
          checkString(node, node.value);
        }
      },
      TemplateLiteral(node) {
        const writtenParts = node.quasis.map((quasi) => quasi.value.cooked).join(" ");
        checkString(node, writtenParts);
      },
    };
  },
};
