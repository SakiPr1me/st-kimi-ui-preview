let translate = key => key;
export const setTranslator = fn => { translate = fn; };
export const t = key => translate(key);
