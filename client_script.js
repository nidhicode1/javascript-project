/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 */
define([], function () {
    
    function pageInit(context) {
        var filterButton = document.getElementById('custpage_filter_btn');
        if (filterButton) {
            filterButton.addEventListener('click', applyFilter);
        }
    }

    function applyFilter() {
        var salesOrderFilterValue = document.getElementById('custpage_filter_salesorder').value;
        window.location.href = window.location.pathname + '?custpage_action=filter&custpage_filter_salesorder=' + encodeURIComponent(salesOrderFilterValue);
    }
    
    return {
        pageInit: pageInit
    };
});
