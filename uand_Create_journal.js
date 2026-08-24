/**
 * @NApiVersion 2.x
 * @NScriptType MapReduceScript
 * @NModuleScope SameAccount
 */

define(['N/file', 'N/record', 'N/log', 'N/error','N/search'], function (file, record, log, error,search) {

    function getInputData(context) {
        // Retrieve the file from the file cabinet (you can set this path dynamically)
        var fileId = '2150265'; // Replace with the internal ID of your uploaded CSV file
        var csvFile = file.load({ id: fileId });
        var csvContent = csvFile.getContents();
        log.debug("csvContent", csvContent);
        // Parse CSV content
        var rows = csvContent.split('\n');
        var data = [];

        for (var i = 1; i < rows.length; i++) { // Skip header row
            if (rows[i].trim() === '') continue; // Skip empty rows

            var columns = rows[i].split(',');

            data.push({
                orderId: columns[1],
                amount: parseFloat(columns[2])
            });
        }
        log.debug("data", data);

        return data;
    }

    function map(context) {
        var orderData = JSON.parse(context.value);
        log.debug("orderData", orderData);
        var orderID = orderData.orderId;
        var amount = orderData.amount;
        log.debug("orderData ID", orderID);
        log.debug("amount", amount);
        

        try {
            // Create a new journal entry record
            var journalEntry = record.create({
                type: record.Type.JOURNAL_ENTRY,
                isDynamic: true
            });
            if (amount > 0) {
                // Set journal entry header fields
                journalEntry.setValue({
                    fieldId: 'subsidiary',
                    value: 10 // Replace with the correct subsidiary ID
                });
                journalEntry.setValue({
                    fieldId: 'trandate',
                    // value: new Date() // Set the transaction date to today
                    value: new Date('10/12/2024') // Set the transaction date to today

                });
                journalEntry.setValue({
                    fieldId: 'memo',
                    value: 'Settled by UAND' // Description for the journal
                });
                journalEntry.setValue({
                    fieldId: 'custbody_settled_so_id',
                    value: orderID // Shopify orderID
                });

                // Add first line (Debit line)
                journalEntry.selectNewLine({
                    sublistId: 'line'
                });
                journalEntry.setCurrentSublistValue({
                    sublistId: 'line',
                    fieldId: 'account',
                    value: 480 // Amazon FBA Fees : FBA Fees
                });
                journalEntry.setCurrentSublistValue({
                    sublistId: 'line',
                    fieldId: 'debit',
                    value: amount // Amount for debit
                });
                journalEntry.setCurrentSublistValue({
                    sublistId: 'line',
                    fieldId: 'credit',
                    value: 0 // No credit for this line
                });
                journalEntry.setCurrentSublistValue({
                    sublistId: 'line',
                    fieldId: 'department',
                    value: 13
                });
                journalEntry.setCurrentSublistValue({
                    sublistId: 'line',
                    fieldId: 'memo',
                    value: 'Shopify US:Amazon Fulfillment Fee(FBA) by UAND'
                });
                journalEntry.commitLine({
                    sublistId: 'line'
                });

                // Add second line (Credit line)
                journalEntry.selectNewLine({
                    sublistId: 'line'
                });
                journalEntry.setCurrentSublistValue({
                    sublistId: 'line',
                    fieldId: 'account',
                    value: 268 //Amazon USA Control Account
                });
                journalEntry.setCurrentSublistValue({
                    sublistId: 'line',
                    fieldId: 'debit',
                    value: 0 // No debit for this line
                });
                journalEntry.setCurrentSublistValue({
                    sublistId: 'line',
                    fieldId: 'credit',
                    value: amount // Amount for credit
                });
                journalEntry.setCurrentSublistValue({
                    sublistId: 'line',
                    fieldId: 'department',
                    value: 13
                });
                journalEntry.setCurrentSublistValue({
                    sublistId: 'line',
                    fieldId: 'memo',
                    value: 'Shopify US:Amazon Fulfillment Fee(FBA) by UAND'
                });
                journalEntry.commitLine({
                    sublistId: 'line'
                });

                // Save the journal entry
                var journalEntryId = journalEntry.save();
                log.debug({
                    title: 'Journal Entry Created',
                    details: 'Journal Entry ID: ' + journalEntryId
                });
            }
           if (journalEntryId) {
                // Search for the invoice by order ID
                var invoiceSearch = search.create({
                    type: 'invoice',
                    filters: [
                        ['custbody_marketplace_id', 'is', orderData.orderId]

                    ],
                    columns: ['internalid']
                });

                var searchResult = invoiceSearch.run().getRange({ start: 0, end: 1 });

                if (searchResult.length > 0) {
                    var invoiceId = searchResult[0].getValue('internalid');
                    log.debug("invoiceId", invoiceId);
                    record.submitFields({
                        type: record.Type.INVOICE,
                        id: invoiceId,
                        values: { custbody_fba_journal: journalEntryId },
                    });
                }
           }




        } catch (e) {
            log.error({
                title: 'Error Creating Journal Entry',
                details: e.message
            });
        }
    }

    return {
        getInputData: getInputData,
        map: map
    };

});
