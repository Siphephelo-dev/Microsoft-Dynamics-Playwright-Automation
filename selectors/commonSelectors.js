/**
 * commonSelectors
 *
 * Selectors shared across all modules / Lines of Business.
 * Prefer aria-label and role-based selectors over class/id where possible
 * so these survive minor D365 UI updates.
 */
const commonSelectors = {

    // Action buttons
    saveButton:   "button[aria-label='Save']",
    okButton:     "button[aria-label='OK']",
    yesButton:    "button[aria-label='Yes']",
    noButton:     "button[aria-label='No']",
    cancelButton: "button[aria-label='Cancel']",
    newButton:    "button[aria-label='New']",

    // Navigation
    navPaneIcon: "#navPaneModuleID",

    // Loading / overlay
    loadingSpinner: "//*[contains(@class,'loading')]",
    blockingOverlay: "#ShellBlockingDiv",

    // Generic grid helpers
    gridOptionsButton: "button[aria-label='Grid options']",
};

module.exports = { commonSelectors };
