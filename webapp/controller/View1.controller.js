sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/core/library",
    "sap/ui/core/Fragment",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "sap/ui/model/json/JSONModel"
], function (Controller, Filter, FilterOperator, coreLibrary, Fragment, MessageBox, MessageToast, JSONModel) {
    "use strict";

    var ValueState = coreLibrary.ValueState;

    return Controller.extend("com.sap.fiori.lgr.controller.View1", {

        onInit: function () {
            this._oTable = this.byId("ledgerTable");
            this._oDataModel = this.getOwnerComponent().getModel();
            this._oDataModel.setDefaultBindingMode("TwoWay");

            var oViewModel = new JSONModel({
                editMode: false,
                isEditEnabled: false,
                isDeleteEnabled: false,
                idState: ValueState.None,
                nameState: ValueState.None,
                openingState: ValueState.None,
                debitState: ValueState.None,
                creditState: ValueState.None,
                isBusy: false
            });
            this.getView().setModel(oViewModel, "viewModel");
        },

        /**
         * UPDATED FUNCTION
         * Triggered by the 'search' event of the FilterBar (the "Go" button).
         * Gathers values from all filter fields and applies them to the table binding.
         * @param {sap.ui.base.Event} oEvent The event object.
         */
        onFilter: function (oEvent) {
            // Build filter array
            var aFilter = [];
            var oView = this.getView();
            var sSupplierId = oView.byId("filterSupplierId").getValue();
            var sSupplierName = oView.byId("filterSupplierName").getValue();
            var sOpeningBalance = oView.byId("filterOpeningBalance").getValue();
            var sDebit = oView.byId("filterDebit").getValue();
            var sCredit = oView.byId("filterCredit").getValue();
            var sClosingBalance = oView.byId("filterClosingBalance").getValue();


            if (sSupplierId) {
                aFilter.push(new Filter("SupplierId", FilterOperator.Contains, sSupplierId));
            }
            if (sSupplierName) {
                aFilter.push(new Filter("SupplierName", FilterOperator.Contains, sSupplierName));
            }
            if (sOpeningBalance) {
                aFilter.push(new Filter("OpeningBalance", FilterOperator.EQ, sOpeningBalance));
            }
            if (sDebit) {
                aFilter.push(new Filter("Debit", FilterOperator.EQ, sDebit));
            }
            if (sCredit) {
                aFilter.push(new Filter("Credit", FilterOperator.EQ, sCredit));
            }
            if (sClosingBalance) {
                aFilter.push(new Filter("ClosingBalance", FilterOperator.EQ, sClosingBalance));
            }

            // Get list binding
            var oBinding = this._oTable.getBinding("items");
            
            // Apply filter. If filter array is empty, all items will be shown
            oBinding.filter(aFilter);
        },

        formatClosingBalanceState: function (fValue) {
            if (fValue < 0) return ValueState.Error;
            if (fValue > 0) return ValueState.Success;
            return ValueState.None;
        },

        onSelectionChange: function () {
            var aSelected = this._oTable.getSelectedItems();
            var oViewModel = this.getView().getModel("viewModel");
            oViewModel.setProperty("/isEditEnabled", aSelected.length === 1);
            oViewModel.setProperty("/isDeleteEnabled", aSelected.length > 0);
        },

        onAddSupplier: function () {
            var oViewModel = this.getView().getModel("viewModel");
            oViewModel.setProperty("/editMode", false);
            this._resetValueStates();
            var oContext = this._oDataModel.createEntry("/ZC_LGR");
            this._openDialog(oContext);
        },

        onEditSupplier: function () {
            var oViewModel = this.getView().getModel("viewModel");
            oViewModel.setProperty("/editMode", true);
            this._resetValueStates();
            var oContext = this._oTable.getSelectedItem().getBindingContext();
            this._openDialog(oContext);
        },

        _resetValueStates: function () {
            var oViewModel = this.getView().getModel("viewModel");
            oViewModel.setProperty("/idState", ValueState.None);
            oViewModel.setProperty("/nameState", ValueState.None);
            oViewModel.setProperty("/openingState", ValueState.None);
            oViewModel.setProperty("/debitState", ValueState.None);
            oViewModel.setProperty("/creditState", ValueState.None);
        },

        onValidateInput: function (oEvent) {
            var oInput = oEvent.getSource();
            var valueState = oInput.getValue() ? ValueState.None : ValueState.Error;
            var sId = oInput.getId();

            var oViewModel = this.getView().getModel("viewModel");
            if (sId.includes("supplierIdInput")) {
                oViewModel.setProperty("/idState", valueState);
            }
            if (sId.includes("supplierNameInput")) {
                oViewModel.setProperty("/nameState", valueState);
            }
            if (sId.includes("openingBalanceInput")) {
                oViewModel.setProperty("/openingState", valueState);
            }
            if (sId.includes("debitInput")) {
                oViewModel.setProperty("/debitState", valueState);
            }
            if (sId.includes("creditInput")) {
                oViewModel.setProperty("/creditState", valueState);
            }
            oInput.setValueState(valueState);
        },

        onSaveSupplier: function () {
            var oView = this.getView();
            var oViewModel = oView.getModel("viewModel");
            var sId = oView.byId("supplierIdInput").getValue().trim();
            var sName = oView.byId("supplierNameInput").getValue().trim();
            var fOpening = oView.byId("openingBalanceInput").getValue();
            var fDebit = oView.byId("debitInput").getValue();
            var fCredit = oView.byId("creditInput").getValue();

            // Ensure proper decimal format for OData
            fOpening = fOpening ? parseFloat(fOpening).toFixed(2) : "0.00";
            fDebit = fDebit ? parseFloat(fDebit).toFixed(2) : "0.00";
            fCredit = fCredit ? parseFloat(fCredit).toFixed(2) : "0.00";

            var bValid = true;

            if (!sId) {
                oViewModel.setProperty("/idState", ValueState.Error);
                oView.byId("supplierIdInput").setValueState(ValueState.Error);
                bValid = false;
            }
            if (!sName) {
                oViewModel.setProperty("/nameState", ValueState.Error);
                oView.byId("supplierNameInput").setValueState(ValueState.Error);
                bValid = false;
            }
            if (!bValid) {
                MessageBox.error(oView.getModel("i18n").getResourceBundle().getText("dialogRequiredFields"));
                return;
            }

            var oContext = oView.byId("supplierDialog").getBindingContext();

            oViewModel.setProperty("/isBusy", true);

            if (!oViewModel.getProperty("/editMode")) {
                this._oDataModel.create("/ZC_LGR", {
                    SupplierId: sId,
                    SupplierName: sName,
                    OpeningBalance: fOpening,
                    Debit: fDebit,
                    Credit: fCredit,
                    ClosingBalance: (parseFloat(fOpening) - parseFloat(fDebit) + parseFloat(fCredit)).toFixed(2)
                }, {
                    success: () => {
                        MessageToast.show(oView.getModel("i18n").getResourceBundle().getText("supplierCreatedSuccess"));
                        oViewModel.setProperty("/isBusy", false);
                        this._oTable.getBinding("items").refresh();
                        oView.byId("supplierDialog").close();
                    },
                    error: () => {
                        oViewModel.setProperty("/isBusy", false);
                        MessageBox.error(oView.getModel("i18n").getResourceBundle().getText("supplierCreatedError"));
                    }
                });
            } else {
                oContext.setProperty("SupplierName", sName);
                oContext.setProperty("OpeningBalance", fOpening);
                oContext.setProperty("Debit", fDebit);
                oContext.setProperty("Credit", fCredit);
                oContext.setProperty("ClosingBalance", (parseFloat(fOpening) + parseFloat(fDebit) - parseFloat(fCredit)).toFixed(2));

                this._oDataModel.submitChanges({
                    success: () => {
                        MessageToast.show(oView.getModel("i18n").getResourceBundle().getText("supplierUpdatedSuccess"));
                        oViewModel.setProperty("/isBusy", false);
                        this._oTable.getBinding("items").refresh();
                        oView.byId("supplierDialog").close();
                    },
                    error: () => {
                        oViewModel.setProperty("/isBusy", false);
                        MessageBox.error(oView.getModel("i18n").getResourceBundle().getText("supplierUpdatedError"));
                    }
                });
            }
        },

        onCancelDialog: function () {
            var oDialog = this.byId("supplierDialog");
            var oContext = oDialog.getBindingContext();
            this._oDataModel.resetChanges([oContext.getPath()]);
            oDialog.close();
        },

        onDeleteSupplier: function () {
            var aSelected = this._oTable.getSelectedItems();
            if (!aSelected.length) return;

            MessageBox.confirm(this.getView().getModel("i18n").getResourceBundle().getText("confirmDelete", [aSelected.length]), {
                title: this.getView().getModel("i18n").getResourceBundle().getText("confirmDeleteTitle"),
                onClose: (sAction) => {
                    if (sAction === MessageBox.Action.OK) {
                        aSelected.forEach(item => this._oDataModel.remove(item.getBindingContext().getPath()));
                        this._oDataModel.submitChanges({
                            success: () => MessageToast.show(this.getView().getModel("i1-8n").getResourceBundle().getText("deleteSuccess")),
                            error: () => MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("deleteError"))
                        });
                    }
                }
            });
        },

        _openDialog: function (oContext) {
            if (!this._pDialog) {
                this._pDialog = Fragment.load({
                    id: this.getView().getId(),
                    name: "com.sap.fiori.lgr.view.SupplierDialog",
                    controller: this
                }).then(oDialog => {
                    this.getView().addDependent(oDialog);
                    return oDialog;
                });
            }

            this._pDialog.then(oDialog => {
                oDialog.setBindingContext(oContext);
                oDialog.open();
            });
        }
    });
});

