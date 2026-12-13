// Escapes characters that have a special meaning in a regular expression,
// so user input like "a.c" is searched literally instead of acting as a pattern.
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = escapeRegex;