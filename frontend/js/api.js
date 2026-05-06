/* ═══════════════════════════════════════════════
   api.js — Backend communication layer
   ═══════════════════════════════════════════════ */
'use strict';

var API = (function () {
  var _token = null;
  var _user  = null;
  var BASE   = '/api';

  /* ── Core fetch ── */
  function req(method, path, body) {
    var opts = {
      method:  method,
      headers: { 'Content-Type': 'application/json' }
    };
    if (_token) opts.headers['Authorization'] = 'Bearer ' + _token;
    if (body)   opts.body = JSON.stringify(body);

    return fetch(BASE + path, opts).then(function (res) {
      if (res.status === 401) {
        API.clearSession();
        if (window.App) App.showLogin('Session expired — please sign in again.');
        return Promise.reject(new Error('Unauthorized'));
      }
      return res.json().then(function (data) {
        if (!res.ok) return Promise.reject(new Error(data.error || 'Request failed'));
        return data;
      });
    });
  }

  /* ── Session ── */
  function setSession(token, user) {
    _token = token;
    _user  = user;
    try { sessionStorage.setItem('kb_t', token); sessionStorage.setItem('kb_u', JSON.stringify(user)); } catch (e) {}
  }

  function restoreSession() {
    try {
      var t = sessionStorage.getItem('kb_t');
      var u = sessionStorage.getItem('kb_u');
      if (t && u) { _token = t; _user = JSON.parse(u); return true; }
    } catch (e) {}
    return false;
  }

  function clearSession() {
    _token = null; _user = null;
    try { sessionStorage.removeItem('kb_t'); sessionStorage.removeItem('kb_u'); } catch (e) {}
  }

  return {
    setSession:     setSession,
    restoreSession: restoreSession,
    clearSession:   clearSession,
    getUser:    function () { return _user; },
    isLoggedIn: function () { return !!_token && !!_user; },
    isAdmin:    function () { return _user && _user.role === 'admin'; },
    isAgent:    function () { return _user && _user.role === 'sales'; },
    userId:     function () { return _user ? _user.id : null; },

    /* Auth */
    auth: {
      login: function (email, password) {
        return req('POST', '/auth/login', { email: email, password: password }).then(function (d) {
          setSession(d.token, d.user);
          return d;
        });
      },
      me: function () { return req('GET', '/auth/me'); }
    },

    /* Dashboard */
    dashboard: function () { return req('GET', '/dashboard'); },

    /* Deals */
    deals: {
      list:        function (p)    { return req('GET', '/deals' + (p ? '?' + new URLSearchParams(p) : '')); },
      get:         function (id)   { return req('GET', '/deals/' + id); },
      create:      function (b)    { return req('POST', '/deals', b); },
      status:      function (id,s) { return req('PATCH', '/deals/' + id + '/status', { status: s }); },
      design:      function (id,b) { return req('PATCH', '/deals/' + id + '/design', b); },
      downpayment: function (id)   { return req('PATCH', '/deals/' + id + '/downpayment', {}); },
      designImg:   function (id)   { return req('GET', '/deals/' + id + '/design-image'); }
    },

    /* Agents */
    agents: {
      list:           function ()      { return req('GET', '/agents'); },
      create:         function (b)     { return req('POST', '/agents', b); },
      update:         function (id, b) { return req('PATCH', '/agents/' + id, b); },
      toggle:         function (id)    { return req('PATCH', '/agents/' + id + '/toggle', {}); },
      password:       function (id, p) { return req('PATCH', '/agents/' + id + '/password', { password: p }); },
      delete:         function (id)    { return req('DELETE', '/agents/' + id); }
    },

    /* Admin profile */
    profile: function (b) { return req('PATCH', '/admin/profile', b); },

    /* Commissions */
    commissions: {
      my:      function ()   { return req('GET', '/commissions/my'); },
      all:     function ()   { return req('GET', '/commissions'); },
      approve: function (id) { return req('PATCH', '/commissions/' + id + '/approve', {}); },
      paid:    function (id) { return req('PATCH', '/commissions/' + id + '/paid', {}); }
    }
  };
})();
