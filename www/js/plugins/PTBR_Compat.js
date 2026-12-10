//=============================================================================
// PTBR_Compat.js
//=============================================================================
/*:
 * @plugindesc Compatibilidade do idioma Portuguese (PT-BR). Deve ser o ultimo plugin.
 * @author Localizacao PT-BR
 * @help
 * - Exibe o idioma como "BR" nas opcoes e usa PT-BR no primeiro boot.
 * - Condicoes de evento ConfigManager.getLanguage() === "English" valem para PT-BR
 *   (os eventos originais so tem ramos EN/JP/FR, sem "senao").
 * - Textos gravados em variaveis nesses ramos sao traduzidos pela tabela
 *   $dataTranslations.ptvars (gerada por localizacao_ptbr/tools/merge.py).
 * - Menu principal: usa Layout_*_PT; escolhas ja vistas ficam cinza tambem em PT;
 *   textos fixos de opcoes do plugin master2015hp.
 */
(function() {
    'use strict';
    var LANG = 'Portuguese';
    var TE = (window.SRD && SRD.TranslationEngine) || {};

    function isPT() {
        return ConfigManager.getLanguage && ConfigManager._language > 0 &&
            ConfigManager.getLanguage() === LANG;
    }

    function withLanguage(lang, fn, self) {
        var g = ConfigManager.getLanguage;
        ConfigManager.getLanguage = function() { return lang; };
        try { return fn.call(self); } finally { ConfigManager.getLanguage = g; }
    }

    // Nome exibido nas opcoes
    var _statusText = Window_Options.prototype.languageStatusText;
    Window_Options.prototype.languageStatusText = function(value) {
        if (TE.languages && TE.languages[value - 1] === LANG) return 'BR';
        return _statusText.apply(this, arguments);
    };

    // Primeiro boot em PT-BR (RG19 escolheria English)
    var _getLanguage = ConfigManager.getLanguage;
    ConfigManager.getLanguage = function() {
        if (this.firstBoot === true && TE.languages) {
            this.firstBoot = false;
            var i = TE.languages.indexOf(LANG);
            if (i >= 0) this.language = i + 1;
        }
        return _getLanguage.call(this);
    };

    // Condicionais de idioma nos eventos: PT segue o ramo English
    var _c111 = Game_Interpreter.prototype.command111;
    Game_Interpreter.prototype.command111 = function() {
        var p = this._params;
        if (p[0] === 12 && String(p[1]).indexOf('getLanguage') >= 0 && isPT()) {
            return withLanguage('English', _c111, this);
        }
        return _c111.call(this);
    };

    // Textos em variaveis
    function ptvar(value) {
        if (typeof value !== 'string' || !isPT()) return value;
        var t = $dataTranslations && $dataTranslations.ptvars;
        return (t && t.hasOwnProperty(value)) ? t[value] : value;
    }
    var _value = Game_Variables.prototype.value;
    Game_Variables.prototype.value = function(variableId) {
        return ptvar(_value.call(this, variableId));
    };

    // Menu principal (MOG_SceneMenu so conhece EN/JP/FR)
    if (Scene_Menu.prototype.createLayout && ImageManager.loadMenusMain) {
        var _createLayout = Scene_Menu.prototype.createLayout;
        Scene_Menu.prototype.createLayout = function() {
            if (!isPT()) return _createLayout.call(this);
            var load = ImageManager.loadMenusMain;
            ImageManager.loadMenusMain = function(name) {
                return load.call(this, String(name).replace(/_ENG$/, '_PT'));
            };
            try { withLanguage('English', _createLayout, this); }
            finally { ImageManager.loadMenusMain = load; }
        };
    }

    // Escolhas ja vistas: acinzentar tambem a versao PT
    if (Game_System.prototype.schoicePushIn) {
        var _push = Game_System.prototype.schoicePushIn;
        Game_System.prototype.schoicePushIn = function(obj, noSearch) {
            _push.apply(this, arguments);
            if (!obj || noSearch) return;
            try {
                var tr = this.schoiceGetJpnVersion(obj.text);
                var pt = tr && tr[LANG];
                if (pt) {
                    this.forceGreyChoice(pt, obj.mapId, obj.evId, obj.pageId, obj.listId, true, true);
                    this.forceGreyChoice(pt.trim().replace(/([ ]?<<.+>>)/ig, ''), obj.mapId, obj.evId, obj.pageId, obj.listId, true, true);
                }
            } catch (e) {}
        };
    }

    // Textos fixos do master2015hp (estilo de botoes)
    if (Window_Options.prototype.buttonStyleGetText && window.master2015hp) {
        var _bsText = Window_Options.prototype.buttonStyleGetText;
        Window_Options.prototype.buttonStyleGetText = function(obj) {
            if (isPT()) {
                var s = master2015hp.isatSnp;
                if (obj === s.buttonstyleOptionNames) return 'Ícones de Botão';
                if (obj === s.buttonstyleHelpText) return '<wordwrap>Escolhe manualmente quais ícones de botão aparecem durante o jogo.';
            }
            return _bsText.apply(this, arguments);
        };
    }
})();
