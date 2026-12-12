'use strict';
'require view';
'require fs';
'require ui';

return view.extend({
    load: function() {
        return fs.exec('/opt/apps/profiles/switch.sh', [ 'status' ]).then(function(res) {
            var out = { current: '', profiles: [], synced: [], configs: [] };
            (res.stdout || '').split('\n').forEach(function(line) {
                var m;
                if ((m = /^current:\s*(\S+)/.exec(line))) out.current = m[1];
                else if ((m = /^profile:\s*(\S+)/.exec(line))) out.profiles.push(m[1]);
                else if ((m = /^synced:\s*(\S+)/.exec(line))) out.synced.push(m[1]);
                else if ((m = /^config:\s*(\S+)/.exec(line))) out.configs.push(m[1]);
            });
            return out;
        });
    },

    run: function(args, reload) {
        return fs.exec('/opt/apps/profiles/switch.sh', args).then(function(res) {
            if (res.code !== 0)
                ui.addNotification(null, E('p', {}, res.stderr || res.stdout || _('Failed')), 'danger');
            else if (reload)
                location.reload();
            return res;
        }).catch(function(e) {
            ui.addNotification(null, E('p', {}, String(e)), 'danger');
        });
    },

    handleSwitch: function(profile) {
        if (!confirm(_('Switch to profile "%s" and reboot?').format(profile)))
            return;
        ui.showModal(_('Switching profile'), [
            E('p', { 'class': 'spinning' }, _('Saving and rebooting into "%s"...').format(profile))
        ]);
        this.run([ 'switch', profile ], false);
    },

    handleDelete: function(profile) {
        if (!confirm(_('Delete profile "%s"?').format(profile)))
            return;
        this.run([ 'delete', profile ], true);
    },

    handleAdd: function() {
        var name = document.getElementById('ckb01-new-profile').value.trim();
        if (!/^[a-z0-9_-]+$/.test(name)) {
            ui.addNotification(null, E('p', {}, _('Invalid profile name')), 'danger');
            return;
        }
        this.run([ 'add', name ], true);
    },

    handleSync: function() {
        var checked = [];
        document.querySelectorAll('.ckb01-sync-check').forEach(function(cb) {
            if (cb.checked)
                checked.push(cb.value);
        });
        this.run([ 'sync-set', checked.join(',') ], true);
    },

    render: function(data) {
        var self = this;

        var profileRows = data.profiles.map(function(profile) {
            return E('div', { 'class': 'cbi-value' }, [
                E('label', { 'class': 'cbi-value-title' },
                    profile + (profile === data.current ? ' (' + _('current') + ')' : '')),
                E('div', { 'class': 'cbi-value-field' }, [
                    E('button', {
                        'class': 'btn cbi-button cbi-button-apply',
                        'disabled': profile === data.current ? '' : null,
                        'click': ui.createHandlerFn(self, 'handleSwitch', profile)
                    }, _('Switch and reboot')),
                    ' ',
                    E('button', {
                        'class': 'btn cbi-button cbi-button-negative',
                        'disabled': profile === data.current ? '' : null,
                        'click': ui.createHandlerFn(self, 'handleDelete', profile)
                    }, _('Delete'))
                ])
            ]);
        });

        var syncRows = data.configs.map(function(name) {
            return E('div', { 'class': 'cbi-value' }, [
                E('label', { 'class': 'cbi-value-title' }, name),
                E('div', { 'class': 'cbi-value-field' }, [
                    E('input', {
                        'type': 'checkbox',
                        'class': 'ckb01-sync-check',
                        'value': name,
                        'checked': data.synced.indexOf(name) >= 0 ? '' : null
                    })
                ])
            ]);
        });

        return E('div', { 'class': 'cbi-map' }, [
            E('h2', {}, _('CKB01 Profiles')),
            E('div', { 'class': 'cbi-map-descr' },
                _('Switching snapshots current settings, applies the target profile, saves, and reboots. Synced files are shared by all profiles; unchecked files are stored per profile.')),
            E('div', { 'class': 'cbi-section' }, [
                E('h3', {}, _('Profiles'))
            ].concat(profileRows).concat([
                E('div', { 'class': 'cbi-value' }, [
                    E('label', { 'class': 'cbi-value-title' }, _('New profile')),
                    E('div', { 'class': 'cbi-value-field' }, [
                        E('input', { 'type': 'text', 'id': 'ckb01-new-profile', 'placeholder': 'travel' }),
                        ' ',
                        E('button', {
                            'class': 'btn cbi-button cbi-button-add',
                            'click': ui.createHandlerFn(self, 'handleAdd')
                        }, _('Add from current settings'))
                    ])
                ])
            ])),
            E('div', { 'class': 'cbi-section' }, [
                E('h3', {}, _('Synced files'))
            ].concat(syncRows).concat([
                E('div', { 'class': 'cbi-value' }, [
                    E('label', { 'class': 'cbi-value-title' }, ''),
                    E('div', { 'class': 'cbi-value-field' }, [
                        E('button', {
                            'class': 'btn cbi-button cbi-button-apply',
                            'click': ui.createHandlerFn(self, 'handleSync')
                        }, _('Save synced files'))
                    ])
                ])
            ]))
        ]);
    },

    handleSaveApply: null,
    handleSave: null,
    handleReset: null
});
