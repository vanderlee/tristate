/*!
 * Tristate v1.2.1
 *
 * Copyright (c) 2013-2017 Martijn W. van der Lee
 * Licensed under the MIT.
 */
/* Based on work by:
 *  Chris Coyier (http://css-tricks.com/indeterminate-checkboxes/)
 *
 * Tristate checkbox with support features
 * pseudo selectors
 * val() overwrite
 */

(function (root) {
    'use strict';

    var instances = new WeakMap();
    var installed = new WeakSet();
    var states = [false, true, null];

    function init(element, options, $) {
        if (instances.has(element)) {
            return instances.get(element);
        }

        var settings = Object.assign({}, options);
        var names = ['unchecked', 'checked', 'indeterminate'];
        names.forEach(function (name) {
            settings[name] = element.getAttribute(name + 'value') || settings[name];
        });
        var state = settings.state;
        if (state === undefined) {
            state = element.indeterminate || element.hasAttribute('indeterminate') ? null : element.checked;
        }

        function parse(value) {
            var index = [1, 0, 2].find(function (index) { return settings[names[index]] === value; });
            return states[index];
        }

        function getValue(name) {
            var value = element.getAttribute('value');
            return settings[name] === undefined ? (value === null ? undefined : value) : settings[name];
        }

        function refresh(callback) {
            if (state === null) element.setAttribute('indeterminate', 'indeterminate');
            else element.removeAttribute('indeterminate');
            element.indeterminate = state === null;
            if (state === true) element.setAttribute('checked', 'checked');
            else element.removeAttribute('checked');
            element.checked = state === true;
            if ($) {
                $(element).data('vanderlee.tristate', api.value());
            }
            if (typeof callback === 'function') {
                callback.call($ ? $(element) : element, state, api.value());
            }
        }

        var api = {
            state: function (value) {
                if (value === undefined) {
                    return state;
                }
                if (states.includes(value)) {
                    state = value;
                    refresh(settings.change);
                }
                return api;
            },
            value: function (value) {
                if (value === undefined) {
                    return getValue(names[states.indexOf(state)]);
                }
                var next = parse(value);
                if (next !== undefined) {
                    api.state(next);
                }
            },
            getChecked: function () { return getValue('checked'); },
            getUnchecked: function () { return getValue('unchecked'); },
            getIndeterminate: function () { return getValue('indeterminate'); }
        };

        if (settings.value !== undefined) {
            var initial = parse(settings.value);
            if (initial !== undefined) {
                state = initial;
            }
        }
        function change(event) {
            if ($ && (event.isTrigger || !Object.prototype.hasOwnProperty.call(event, 'which'))) {
                event.preventDefault();
            }
            var step = settings.reverse ? 2 : 1;
            var index = states.indexOf(state);
            api.state(index < 0 ? (settings.reverse ? true : false) : states[(index + step) % 3]);
        }
        if ($) {
            $(element).bind('change', change);
        } else {
            element.addEventListener('change', change);
        }
        instances.set(element, api);
        refresh(settings.init);
        return api;
    }

    function tristate(element, options) {
        if (!element || element.tagName !== 'INPUT' || element.type !== 'checkbox') {
            throw new TypeError('tristate requires a checkbox input');
        }
        return init(element, options);
    }

    tristate.install = function ($) {
        if (installed.has($)) {
            return;
        }
        installed.add($);
        var pluginName = 'tristate';
        var valFunction = $.fn.val;
        var dataKey = 'vanderlee.' + pluginName;
        var pluginKey = 'plugin.' + dataKey;

        $.fn.tristate = function (options, value) {
            var result = this;
            this.each(function () {
                if (this.tagName !== 'INPUT' || this.type !== 'checkbox') return;
                var api = $.data(this, pluginKey);
                if (!api) {
                    $.data(this, pluginKey, init(this, options, $));
                } else if (typeof options === 'string') {
                    if (value === undefined) {
                        result = api[options]();
                        return false;
                    }
                    api[options](value);
                }
            });
            return result;
        };

        $.fn.val = function (value) {
            var data = this.data(dataKey);
            if (data === undefined) return valFunction.apply(this, arguments);
            if (value === undefined) return data;
            return this.data(dataKey, value);
        };

        var filters = $.expr.pseudos || $.expr.filters;
        filters.tristate = function (element) { return instances.has(element); };
        filters.indeterminate = function (element) {
            return instances.has(element) && element.indeterminate;
        };
        filters.determinate = function (element) { return !filters.indeterminate(element); };
    };

    if (typeof module === 'object' && module.exports) {
        module.exports = tristate;
    } else {
        root.tristate = tristate;
    }
    if (root.jQuery) {
        tristate.install(root.jQuery);
    }
})(typeof window === 'undefined' ? globalThis : window);
