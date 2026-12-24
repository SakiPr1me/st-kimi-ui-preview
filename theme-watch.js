// Mobile ST temporarily fixes the root and updates --doc-height when the keyboard changes the viewport.
// Compare inline declarations only. Even clientWidth on a hidden card can force
// layout of the entire chat before ST clears position in its animation frame.
export function rootThemeChanged(root) {
    const snapshot = () => root.style.cssText.replace(/(^|;)\s*(?:position|--doc-height)\s*:[^;]*/gi, '$1').replace(/;+/g, ';').replace(/^[;\s]+|[;\s]+$/g, '');
    let previous = snapshot();
    return () => {
        const next = snapshot();
        if (next === previous) return false;
        previous = next;
        return true;
    };
}
