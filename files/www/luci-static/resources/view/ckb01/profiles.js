'use strict';
'require view';
'require fs';
'require ui';

return view.extend({
    load: function() {
        return fs.exec('/opt/apps/profiles/switch.sh', [ 'status' ]).then(function(res) {
            return res.stdout || '';
        }).catch(function() {
            return '';
        });
    },

    handleSwitch: function(profile) {
        if (!confirm(_('Switch to profile "%s" and reboot?').format(profile)))
            return;
        ui.showModal(_('Switching profile'), [
            E('p', { 'class': 'spinning' }, _('Saving and rebooting into "%s"...').format(profile))
        ]);
        fs.exec('/opt/apps/profiles/switch.sh', [ profile ]).catch(function() {});
    },

    render: function(status) {
        var self = this;
        var current = '';
        var m = /current:\s*(\S+)/.exec(status || '');
        if (m)
            current = m[1];

        var rows = [ 'ap', 'router', 'router-nat' ].map(function(profile) {
            return E('div', { 'class': 'cbi-value' }, [
                E('label', { 'class': 'cbi-value-title' }, profile + (profile === current ? ' (' + _('current') + ')' : '')),
                E('div', { 'class': 'cbi-value-field' }, [
                    E('button', {
                        'class': 'btn cbi-button cbi-button-apply',
                        'disabled': profile === current ? '' : null,
                        'click': ui.createHandlerFn(self, 'handleSwitch', profile)
                    }, _('Switch and reboot'))
                ])
            ]);
        });

        return E('div', { 'class': 'cbi-map' }, [
            E('h2', {}, _('CKB01 Profiles')),
            E('div', { 'class': 'cbi-map-descr' },
                _('Switching snapshots the current settings into its profile, applies the target profile, saves, and reboots.')),
            E('div', { 'class': 'cbi-section' }, rows)
        ]);
    },

    handleSaveApply: null,
    handleSave: null,
    handleReset: null
});
