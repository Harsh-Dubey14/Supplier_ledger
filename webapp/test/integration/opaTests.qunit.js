/* global QUnit */
QUnit.config.autostart = false;

sap.ui.require(["ledger/zlgr/test/integration/AllJourneys"
], function () {
	QUnit.start();
});
