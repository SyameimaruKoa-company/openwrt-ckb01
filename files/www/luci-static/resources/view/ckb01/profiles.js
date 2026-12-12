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
                ui.addNotification(null, E('p', {}, res.stderr || res.stdout || '失敗しました'), 'danger');
            else if (reload)
                location.reload();
            return res;
        }).catch(function(e) {
            ui.addNotification(null, E('p', {}, String(e)), 'danger');
        });
    },

    handleSwitch: function(profile) {
        if (!confirm('プロファイル「' + profile + '」に切り替えて再起動しますか？現在の設定は保存されます。'))
            return;
        ui.showModal('プロファイル切り替え中', [
            E('p', { 'class': 'spinning' }, 'プロファイル「' + profile + '」に切り替えて再起動しています…')
        ]);
        this.run([ 'switch', profile ], false);
    },

    handleDelete: function(profile) {
        if (!confirm('プロファイル「' + profile + '」を削除しますか？'))
            return;
        this.run([ 'delete', profile ], true);
    },

    handleAdd: function() {
        var name = document.getElementById('ckb01-new-profile').value.trim();
        if (!/^[a-z0-9_-]+$/.test(name)) {
            ui.addNotification(null, E('p', {}, 'プロファイル名は英小文字、数字、ハイフン、アンダースコアのみ使用できます'), 'danger');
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
        this.run([ 'set-sync' ].concat(checked), true);
    },

    handlePersist: function() {
        return fs.exec('/usr/sbin/ckb01-save', []).then(function(res) {
            if (res.code !== 0)
                ui.addNotification(null, E('p', {}, res.stderr || res.stdout || '永続化に失敗しました'), 'danger');
            else
                ui.addNotification(null, E('p', {}, '永続化しました'), 'info');
            return res;
        }).catch(function(e) {
            ui.addNotification(null, E('p', {}, String(e)), 'danger');
        });
    },

    render: function(data) {
        var self = this;

        var profileRows = data.profiles.map(function(profile) {
            var isCurrent = (profile === data.current);
            return E('div', { 'class': 'cbi-value' }, [
                E('label', { 'class': 'cbi-value-title' },
                    profile + (isCurrent ? '（現在）' : '')),
                E('div', { 'class': 'cbi-value-field' }, [
                    E('button', {
                        'class': 'btn cbi-button-action',
                        'disabled': isCurrent ? 'disabled' : null,
                        'click': ui.createHandlerFn(self, 'handleSwitch', profile)
                    }, '切り替えて再起動'),
                    ' ',
                    E('button', {
                        'class': 'btn cbi-button-negative',
                        'click': ui.createHandlerFn(self, 'handleDelete', profile)
                    }, '削除')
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
                        'checked': data.synced.indexOf(name) >= 0 ? 'checked' : null
                    })
                ])
            ]);
        });

        return E('div', {}, [
            E('h2', {}, 'CKB01プロファイル'),
            E('div', { 'class': 'cbi-section-descr' },
                '切り替えると現在の設定を保存し、対象プロファイルを適用して再起動します。同期ファイルは全プロファイルで共有され、チェックされていないファイルはプロファイルごとに保存されます。'),
            E('div', { 'class': 'cbi-section' },
                profileRows.concat([
                    E('div', { 'class': 'cbi-value' }, [
                        E('label', { 'class': 'cbi-value-title' }, '新規プロファイル'),
                        E('div', { 'class': 'cbi-value-field' }, [
                            E('input', {
                                'type': 'text',
                                'id': 'ckb01-new-profile',
                                'placeholder': '例： travel'
                            }),
                            ' ',
                            E('button', {
                                'class': 'btn cbi-button-action',
                                'click': ui.createHandlerFn(self, 'handleAdd')
                            }, '現在の設定から追加')
                        ])
                    ])
                ])),
            E('div', { 'class': 'cbi-section' }, [
                E('h3', {}, '永続化'),
                E('div', { 'class': 'cbi-section-descr' },
                    '現在の設定を永続ストレージに保存し、再起動後も保持します。'),
                E('button', {
                    'class': 'btn cbi-button-action',
                    'click': ui.createHandlerFn(self, 'handlePersist')
                }, '永続化')
            ]),
            E('div', { 'class': 'cbi-section' },
                [ E('h3', {}, '同期ファイル') ].concat(syncRows).concat([
                    E('button', {
                        'class': 'btn cbi-button-action',
                        'click': ui.createHandlerFn(self, 'handleSync')
                    }, '同期ファイルを保存')
                ]))
        ]);
    },

    handleSaveApply: null,
    handleSave: null,
    handleReset: null
});
