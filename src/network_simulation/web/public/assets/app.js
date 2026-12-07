var js = { exports: {} }, mu = {};
var rv;
function Ey() {
  if (rv) return mu;
  rv = 1;
  var o = /* @__PURE__ */ Symbol.for("react.transitional.element"), U = /* @__PURE__ */ Symbol.for("react.fragment");
  function z(d, X, q) {
    var Q = null;
    if (q !== void 0 && (Q = "" + q), X.key !== void 0 && (Q = "" + X.key), "key" in X) {
      q = {};
      for (var C in X)
        C !== "key" && (q[C] = X[C]);
    } else q = X;
    return X = q.ref, {
      $$typeof: o,
      type: d,
      key: Q,
      ref: X !== void 0 ? X : null,
      props: q
    };
  }
  return mu.Fragment = U, mu.jsx = z, mu.jsxs = z, mu;
}
var dv;
function Ny() {
  return dv || (dv = 1, js.exports = Ey()), js.exports;
}
var f = Ny(), Cs = { exports: {} }, vu = {}, Ds = { exports: {} }, Rs = {};
var mv;
function _y() {
  return mv || (mv = 1, (function(o) {
    function U(R, K) {
      var J = R.length;
      R.push(K);
      l: for (; 0 < J; ) {
        var Sl = J - 1 >>> 1, rl = R[Sl];
        if (0 < X(rl, K))
          R[Sl] = K, R[J] = rl, J = Sl;
        else break l;
      }
    }
    function z(R) {
      return R.length === 0 ? null : R[0];
    }
    function d(R) {
      if (R.length === 0) return null;
      var K = R[0], J = R.pop();
      if (J !== K) {
        R[0] = J;
        l: for (var Sl = 0, rl = R.length, pt = rl >>> 1; Sl < pt; ) {
          var D = 2 * (Sl + 1) - 1, bl = R[D], m = D + 1, _ = R[m];
          if (0 > X(bl, J))
            m < rl && 0 > X(_, bl) ? (R[Sl] = _, R[m] = J, Sl = m) : (R[Sl] = bl, R[D] = J, Sl = D);
          else if (m < rl && 0 > X(_, J))
            R[Sl] = _, R[m] = J, Sl = m;
          else break l;
        }
      }
      return K;
    }
    function X(R, K) {
      var J = R.sortIndex - K.sortIndex;
      return J !== 0 ? J : R.id - K.id;
    }
    if (o.unstable_now = void 0, typeof performance == "object" && typeof performance.now == "function") {
      var q = performance;
      o.unstable_now = function() {
        return q.now();
      };
    } else {
      var Q = Date, C = Q.now();
      o.unstable_now = function() {
        return Q.now() - C;
      };
    }
    var A = [], O = [], x = 1, g = null, M = 3, B = !1, sl = !1, vl = !1, tl = !1, Rl = typeof setTimeout == "function" ? setTimeout : null, Ol = typeof clearTimeout == "function" ? clearTimeout : null, ct = typeof setImmediate < "u" ? setImmediate : null;
    function N(R) {
      for (var K = z(O); K !== null; ) {
        if (K.callback === null) d(O);
        else if (K.startTime <= R)
          d(O), K.sortIndex = K.expirationTime, U(A, K);
        else break;
        K = z(O);
      }
    }
    function Nl(R) {
      if (vl = !1, N(R), !sl)
        if (z(A) !== null)
          sl = !0, Zl || (Zl = !0, Ml());
        else {
          var K = z(O);
          K !== null && al(Nl, K.startTime - R);
        }
    }
    var Zl = !1, I = -1, L = 5, Cl = -1;
    function Bl() {
      return tl ? !0 : !(o.unstable_now() - Cl < L);
    }
    function Kl() {
      if (tl = !1, Zl) {
        var R = o.unstable_now();
        Cl = R;
        var K = !0;
        try {
          l: {
            sl = !1, vl && (vl = !1, Ol(I), I = -1), B = !0;
            var J = M;
            try {
              t: {
                for (N(R), g = z(A); g !== null && !(g.expirationTime > R && Bl()); ) {
                  var Sl = g.callback;
                  if (typeof Sl == "function") {
                    g.callback = null, M = g.priorityLevel;
                    var rl = Sl(
                      g.expirationTime <= R
                    );
                    if (R = o.unstable_now(), typeof rl == "function") {
                      g.callback = rl, N(R), K = !0;
                      break t;
                    }
                    g === z(A) && d(A), N(R);
                  } else d(A);
                  g = z(A);
                }
                if (g !== null) K = !0;
                else {
                  var pt = z(O);
                  pt !== null && al(
                    Nl,
                    pt.startTime - R
                  ), K = !1;
                }
              }
              break l;
            } finally {
              g = null, M = J, B = !1;
            }
            K = void 0;
          }
        } finally {
          K ? Ml() : Zl = !1;
        }
      }
    }
    var Ml;
    if (typeof ct == "function")
      Ml = function() {
        ct(Kl);
      };
    else if (typeof MessageChannel < "u") {
      var Jl = new MessageChannel(), Il = Jl.port2;
      Jl.port1.onmessage = Kl, Ml = function() {
        Il.postMessage(null);
      };
    } else
      Ml = function() {
        Rl(Kl, 0);
      };
    function al(R, K) {
      I = Rl(function() {
        R(o.unstable_now());
      }, K);
    }
    o.unstable_IdlePriority = 5, o.unstable_ImmediatePriority = 1, o.unstable_LowPriority = 4, o.unstable_NormalPriority = 3, o.unstable_Profiling = null, o.unstable_UserBlockingPriority = 2, o.unstable_cancelCallback = function(R) {
      R.callback = null;
    }, o.unstable_forceFrameRate = function(R) {
      0 > R || 125 < R ? console.error(
        "forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported"
      ) : L = 0 < R ? Math.floor(1e3 / R) : 5;
    }, o.unstable_getCurrentPriorityLevel = function() {
      return M;
    }, o.unstable_next = function(R) {
      switch (M) {
        case 1:
        case 2:
        case 3:
          var K = 3;
          break;
        default:
          K = M;
      }
      var J = M;
      M = K;
      try {
        return R();
      } finally {
        M = J;
      }
    }, o.unstable_requestPaint = function() {
      tl = !0;
    }, o.unstable_runWithPriority = function(R, K) {
      switch (R) {
        case 1:
        case 2:
        case 3:
        case 4:
        case 5:
          break;
        default:
          R = 3;
      }
      var J = M;
      M = R;
      try {
        return K();
      } finally {
        M = J;
      }
    }, o.unstable_scheduleCallback = function(R, K, J) {
      var Sl = o.unstable_now();
      switch (typeof J == "object" && J !== null ? (J = J.delay, J = typeof J == "number" && 0 < J ? Sl + J : Sl) : J = Sl, R) {
        case 1:
          var rl = -1;
          break;
        case 2:
          rl = 250;
          break;
        case 5:
          rl = 1073741823;
          break;
        case 4:
          rl = 1e4;
          break;
        default:
          rl = 5e3;
      }
      return rl = J + rl, R = {
        id: x++,
        callback: K,
        priorityLevel: R,
        startTime: J,
        expirationTime: rl,
        sortIndex: -1
      }, J > Sl ? (R.sortIndex = J, U(O, R), z(A) === null && R === z(O) && (vl ? (Ol(I), I = -1) : vl = !0, al(Nl, J - Sl))) : (R.sortIndex = rl, U(A, R), sl || B || (sl = !0, Zl || (Zl = !0, Ml()))), R;
    }, o.unstable_shouldYield = Bl, o.unstable_wrapCallback = function(R) {
      var K = M;
      return function() {
        var J = M;
        M = K;
        try {
          return R.apply(this, arguments);
        } finally {
          M = J;
        }
      };
    };
  })(Rs)), Rs;
}
var vv;
function zy() {
  return vv || (vv = 1, Ds.exports = _y()), Ds.exports;
}
var Ms = { exports: {} }, W = {};
var hv;
function Oy() {
  if (hv) return W;
  hv = 1;
  var o = /* @__PURE__ */ Symbol.for("react.transitional.element"), U = /* @__PURE__ */ Symbol.for("react.portal"), z = /* @__PURE__ */ Symbol.for("react.fragment"), d = /* @__PURE__ */ Symbol.for("react.strict_mode"), X = /* @__PURE__ */ Symbol.for("react.profiler"), q = /* @__PURE__ */ Symbol.for("react.consumer"), Q = /* @__PURE__ */ Symbol.for("react.context"), C = /* @__PURE__ */ Symbol.for("react.forward_ref"), A = /* @__PURE__ */ Symbol.for("react.suspense"), O = /* @__PURE__ */ Symbol.for("react.memo"), x = /* @__PURE__ */ Symbol.for("react.lazy"), g = /* @__PURE__ */ Symbol.for("react.activity"), M = /* @__PURE__ */ Symbol.for("react.view_transition"), B = Symbol.iterator;
  function sl(m) {
    return m === null || typeof m != "object" ? null : (m = B && m[B] || m["@@iterator"], typeof m == "function" ? m : null);
  }
  var vl = {
    isMounted: function() {
      return !1;
    },
    enqueueForceUpdate: function() {
    },
    enqueueReplaceState: function() {
    },
    enqueueSetState: function() {
    }
  }, tl = Object.assign, Rl = {};
  function Ol(m, _, w) {
    this.props = m, this.context = _, this.refs = Rl, this.updater = w || vl;
  }
  Ol.prototype.isReactComponent = {}, Ol.prototype.setState = function(m, _) {
    if (typeof m != "object" && typeof m != "function" && m != null)
      throw Error(
        "takes an object of state variables to update or a function which returns an object of state variables."
      );
    this.updater.enqueueSetState(this, m, _, "setState");
  }, Ol.prototype.forceUpdate = function(m) {
    this.updater.enqueueForceUpdate(this, m, "forceUpdate");
  };
  function ct() {
  }
  ct.prototype = Ol.prototype;
  function N(m, _, w) {
    this.props = m, this.context = _, this.refs = Rl, this.updater = w || vl;
  }
  var Nl = N.prototype = new ct();
  Nl.constructor = N, tl(Nl, Ol.prototype), Nl.isPureReactComponent = !0;
  var Zl = Array.isArray;
  function I() {
  }
  var L = { H: null, A: null, T: null, S: null }, Cl = Object.prototype.hasOwnProperty;
  function Bl(m, _, w) {
    var V = w.ref;
    return {
      $$typeof: o,
      type: m,
      key: _,
      ref: V !== void 0 ? V : null,
      props: w
    };
  }
  function Kl(m, _) {
    return Bl(m.type, _, m.props);
  }
  function Ml(m) {
    return typeof m == "object" && m !== null && m.$$typeof === o;
  }
  function Jl(m) {
    var _ = { "=": "=0", ":": "=2" };
    return "$" + m.replace(/[=:]/g, function(w) {
      return _[w];
    });
  }
  var Il = /\/+/g;
  function al(m, _) {
    return typeof m == "object" && m !== null && m.key != null ? Jl("" + m.key) : _.toString(36);
  }
  function R(m) {
    switch (m.status) {
      case "fulfilled":
        return m.value;
      case "rejected":
        throw m.reason;
      default:
        switch (typeof m.status == "string" ? m.then(I, I) : (m.status = "pending", m.then(
          function(_) {
            m.status === "pending" && (m.status = "fulfilled", m.value = _);
          },
          function(_) {
            m.status === "pending" && (m.status = "rejected", m.reason = _);
          }
        )), m.status) {
          case "fulfilled":
            return m.value;
          case "rejected":
            throw m.reason;
        }
    }
    throw m;
  }
  function K(m, _, w, V, ol) {
    var dl = typeof m;
    (dl === "undefined" || dl === "boolean") && (m = null);
    var hl = !1;
    if (m === null) hl = !0;
    else
      switch (dl) {
        case "bigint":
        case "string":
        case "number":
          hl = !0;
          break;
        case "object":
          switch (m.$$typeof) {
            case o:
            case U:
              hl = !0;
              break;
            case x:
              return hl = m._init, K(
                hl(m._payload),
                _,
                w,
                V,
                ol
              );
          }
      }
    if (hl)
      return ol = ol(m), hl = V === "" ? "." + al(m, 0) : V, Zl(ol) ? (w = "", hl != null && (w = hl.replace(Il, "$&/") + "/"), K(ol, _, w, "", function(ce) {
        return ce;
      })) : ol != null && (Ml(ol) && (ol = Kl(
        ol,
        w + (ol.key == null || m && m.key === ol.key ? "" : ("" + ol.key).replace(
          Il,
          "$&/"
        ) + "/") + hl
      )), _.push(ol)), 1;
    hl = 0;
    var G = V === "" ? "." : V + ":";
    if (Zl(m))
      for (var F = 0; F < m.length; F++)
        V = m[F], dl = G + al(V, F), hl += K(
          V,
          _,
          w,
          dl,
          ol
        );
    else if (F = sl(m), typeof F == "function")
      for (m = F.call(m), F = 0; !(V = m.next()).done; )
        V = V.value, dl = G + al(V, F++), hl += K(
          V,
          _,
          w,
          dl,
          ol
        );
    else if (dl === "object") {
      if (typeof m.then == "function")
        return K(
          R(m),
          _,
          w,
          V,
          ol
        );
      throw _ = String(m), Error(
        "Objects are not valid as a React child (found: " + (_ === "[object Object]" ? "object with keys {" + Object.keys(m).join(", ") + "}" : _) + "). If you meant to render a collection of children, use an array instead."
      );
    }
    return hl;
  }
  function J(m, _, w) {
    if (m == null) return m;
    var V = [], ol = 0;
    return K(m, V, "", "", function(dl) {
      return _.call(w, dl, ol++);
    }), V;
  }
  function Sl(m) {
    if (m._status === -1) {
      var _ = m._result, w = _();
      w.then(
        function(V) {
          (m._status === 0 || m._status === -1) && (m._status = 1, m._result = V, w.status === void 0 && (w.status = "fulfilled", w.value = V));
        },
        function(V) {
          (m._status === 0 || m._status === -1) && (m._status = 2, m._result = V, w.status === void 0 && (w.status = "rejected", w.reason = V));
        }
      ), m._status === -1 && (m._status = 0, m._result = w);
    }
    if (m._status === 1) return m._result.default;
    throw m._result;
  }
  var rl = typeof reportError == "function" ? reportError : function(m) {
    if (typeof window == "object" && typeof window.ErrorEvent == "function") {
      var _ = new window.ErrorEvent("error", {
        bubbles: !0,
        cancelable: !0,
        message: typeof m == "object" && m !== null && typeof m.message == "string" ? String(m.message) : String(m),
        error: m
      });
      if (!window.dispatchEvent(_)) return;
    } else if (typeof process == "object" && typeof process.emit == "function") {
      process.emit("uncaughtException", m);
      return;
    }
    console.error(m);
  };
  function pt(m) {
    var _ = L.T, w = {};
    w.types = _ !== null ? _.types : null, L.T = w;
    try {
      var V = m(), ol = L.S;
      ol !== null && ol(w, V), typeof V == "object" && V !== null && typeof V.then == "function" && V.then(I, rl);
    } catch (dl) {
      rl(dl);
    } finally {
      _ !== null && w.types !== null && (_.types = w.types), L.T = _;
    }
  }
  function D(m) {
    var _ = L.T;
    if (_ !== null) {
      var w = _.types;
      w === null ? _.types = [m] : w.indexOf(m) === -1 && w.push(m);
    } else pt(D.bind(null, m));
  }
  var bl = {
    map: J,
    forEach: function(m, _, w) {
      J(
        m,
        function() {
          _.apply(this, arguments);
        },
        w
      );
    },
    count: function(m) {
      var _ = 0;
      return J(m, function() {
        _++;
      }), _;
    },
    toArray: function(m) {
      return J(m, function(_) {
        return _;
      }) || [];
    },
    only: function(m) {
      if (!Ml(m))
        throw Error(
          "React.Children.only expected to receive a single React element child."
        );
      return m;
    }
  };
  return W.Activity = g, W.Children = bl, W.Component = Ol, W.Fragment = z, W.Profiler = X, W.PureComponent = N, W.StrictMode = d, W.Suspense = A, W.ViewTransition = M, W.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = L, W.__COMPILER_RUNTIME = {
    __proto__: null,
    c: function(m) {
      return L.H.useMemoCache(m);
    }
  }, W.addTransitionType = D, W.cache = function(m) {
    return function() {
      return m.apply(null, arguments);
    };
  }, W.cacheSignal = function() {
    return null;
  }, W.cloneElement = function(m, _, w) {
    if (m == null)
      throw Error(
        "The argument must be a React element, but you passed " + m + "."
      );
    var V = tl({}, m.props), ol = m.key;
    if (_ != null)
      for (dl in _.key !== void 0 && (ol = "" + _.key), _)
        !Cl.call(_, dl) || dl === "key" || dl === "__self" || dl === "__source" || dl === "ref" && _.ref === void 0 || (V[dl] = _[dl]);
    var dl = arguments.length - 2;
    if (dl === 1) V.children = w;
    else if (1 < dl) {
      for (var hl = Array(dl), G = 0; G < dl; G++)
        hl[G] = arguments[G + 2];
      V.children = hl;
    }
    return Bl(m.type, ol, V);
  }, W.createContext = function(m) {
    return m = {
      $$typeof: Q,
      _currentValue: m,
      _currentValue2: m,
      _threadCount: 0,
      Provider: null,
      Consumer: null
    }, m.Provider = m, m.Consumer = {
      $$typeof: q,
      _context: m
    }, m;
  }, W.createElement = function(m, _, w) {
    var V, ol = {}, dl = null;
    if (_ != null)
      for (V in _.key !== void 0 && (dl = "" + _.key), _)
        Cl.call(_, V) && V !== "key" && V !== "__self" && V !== "__source" && (ol[V] = _[V]);
    var hl = arguments.length - 2;
    if (hl === 1) ol.children = w;
    else if (1 < hl) {
      for (var G = Array(hl), F = 0; F < hl; F++)
        G[F] = arguments[F + 2];
      ol.children = G;
    }
    if (m && m.defaultProps)
      for (V in hl = m.defaultProps, hl)
        ol[V] === void 0 && (ol[V] = hl[V]);
    return Bl(m, dl, ol);
  }, W.createRef = function() {
    return { current: null };
  }, W.forwardRef = function(m) {
    return { $$typeof: C, render: m };
  }, W.isValidElement = Ml, W.lazy = function(m) {
    return {
      $$typeof: x,
      _payload: { _status: -1, _result: m },
      _init: Sl
    };
  }, W.memo = function(m, _) {
    return {
      $$typeof: O,
      type: m,
      compare: _ === void 0 ? null : _
    };
  }, W.startTransition = pt, W.unstable_useCacheRefresh = function() {
    return L.H.useCacheRefresh();
  }, W.use = function(m) {
    return L.H.use(m);
  }, W.useActionState = function(m, _, w) {
    return L.H.useActionState(m, _, w);
  }, W.useCallback = function(m, _) {
    return L.H.useCallback(m, _);
  }, W.useContext = function(m) {
    return L.H.useContext(m);
  }, W.useDebugValue = function() {
  }, W.useDeferredValue = function(m, _) {
    return L.H.useDeferredValue(m, _);
  }, W.useEffect = function(m, _) {
    return L.H.useEffect(m, _);
  }, W.useEffectEvent = function(m) {
    return L.H.useEffectEvent(m);
  }, W.useId = function() {
    return L.H.useId();
  }, W.useImperativeHandle = function(m, _, w) {
    return L.H.useImperativeHandle(m, _, w);
  }, W.useInsertionEffect = function(m, _) {
    return L.H.useInsertionEffect(m, _);
  }, W.useLayoutEffect = function(m, _) {
    return L.H.useLayoutEffect(m, _);
  }, W.useMemo = function(m, _) {
    return L.H.useMemo(m, _);
  }, W.useOptimistic = function(m, _) {
    return L.H.useOptimistic(m, _);
  }, W.useReducer = function(m, _, w) {
    return L.H.useReducer(m, _, w);
  }, W.useRef = function(m) {
    return L.H.useRef(m);
  }, W.useState = function(m) {
    return L.H.useState(m);
  }, W.useSyncExternalStore = function(m, _, w) {
    return L.H.useSyncExternalStore(
      m,
      _,
      w
    );
  }, W.useTransition = function() {
    return L.H.useTransition();
  }, W.version = "19.3.1", W;
}
var yv;
function Gs() {
  return yv || (yv = 1, Ms.exports = Oy()), Ms.exports;
}
var Us = { exports: {} }, it = {};
var gv;
function xy() {
  if (gv) return it;
  gv = 1;
  var o = Gs();
  function U(x) {
    var g = "https://react.dev/errors/" + x;
    if (1 < arguments.length) {
      g += "?args[]=" + encodeURIComponent(arguments[1]);
      for (var M = 2; M < arguments.length; M++)
        g += "&args[]=" + encodeURIComponent(arguments[M]);
    }
    return "Minified React error #" + x + "; visit " + g + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
  }
  function z() {
  }
  var d = {
    d: {
      f: z,
      r: function() {
        throw Error(U(522));
      },
      D: z,
      C: z,
      L: z,
      m: z,
      X: z,
      S: z,
      M: z
    },
    p: 0,
    findDOMNode: null
  }, X = /* @__PURE__ */ Symbol.for("react.portal"), q = /* @__PURE__ */ Symbol.for("react.recoverable"), Q = /* @__PURE__ */ Symbol.for("react.optimistic_key");
  function C(x, g, M) {
    var B = 3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
    return {
      $$typeof: X,
      key: B == null ? null : B === Q ? Q : "" + B,
      children: x,
      containerInfo: g,
      implementation: M
    };
  }
  var A = o.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
  function O(x, g) {
    if (x === "font") return "";
    if (typeof g == "string")
      return g === "use-credentials" ? g : "";
  }
  return it.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = d, it.browser = function(x) {
    return { $$typeof: q, _reason: x };
  }, it.createPortal = function(x, g) {
    var M = 2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
    if (!g || g.nodeType !== 1 && g.nodeType !== 9 && g.nodeType !== 11)
      throw Error(U(299));
    return C(x, g, null, M);
  }, it.flushSync = function(x) {
    var g = A.T, M = d.p;
    try {
      if (A.T = null, d.p = 2, x) return x();
    } finally {
      A.T = g, d.p = M, d.d.f();
    }
  }, it.preconnect = function(x, g) {
    typeof x == "string" && (g ? (g = g.crossOrigin, g = typeof g == "string" ? g === "use-credentials" ? g : "" : void 0) : g = null, d.d.C(x, g));
  }, it.prefetchDNS = function(x) {
    typeof x == "string" && d.d.D(x);
  }, it.preinit = function(x, g) {
    if (typeof x == "string" && g && typeof g.as == "string") {
      var M = g.as, B = O(M, g.crossOrigin), sl = typeof g.integrity == "string" ? g.integrity : void 0, vl = typeof g.fetchPriority == "string" ? g.fetchPriority : void 0;
      M === "style" ? d.d.S(
        x,
        typeof g.precedence == "string" ? g.precedence : void 0,
        {
          crossOrigin: B,
          integrity: sl,
          fetchPriority: vl
        }
      ) : M === "script" && d.d.X(x, {
        crossOrigin: B,
        integrity: sl,
        fetchPriority: vl,
        nonce: typeof g.nonce == "string" ? g.nonce : void 0
      });
    }
  }, it.preinitModule = function(x, g) {
    if (typeof x == "string")
      if (typeof g == "object" && g !== null) {
        if (g.as == null || g.as === "script") {
          var M = O(
            g.as,
            g.crossOrigin
          );
          d.d.M(x, {
            crossOrigin: M,
            integrity: typeof g.integrity == "string" ? g.integrity : void 0,
            nonce: typeof g.nonce == "string" ? g.nonce : void 0,
            fetchPriority: typeof g.fetchPriority == "string" ? g.fetchPriority : void 0
          });
        }
      } else g == null && d.d.M(x);
  }, it.preload = function(x, g) {
    if (typeof x == "string" && typeof g == "object" && g !== null && typeof g.as == "string") {
      var M = g.as, B = O(M, g.crossOrigin);
      d.d.L(x, M, {
        crossOrigin: B,
        integrity: typeof g.integrity == "string" ? g.integrity : void 0,
        nonce: typeof g.nonce == "string" ? g.nonce : void 0,
        type: typeof g.type == "string" ? g.type : void 0,
        fetchPriority: typeof g.fetchPriority == "string" ? g.fetchPriority : void 0,
        referrerPolicy: typeof g.referrerPolicy == "string" ? g.referrerPolicy : void 0,
        imageSrcSet: typeof g.imageSrcSet == "string" ? g.imageSrcSet : void 0,
        imageSizes: typeof g.imageSizes == "string" ? g.imageSizes : void 0,
        media: typeof g.media == "string" ? g.media : void 0
      });
    }
  }, it.preloadModule = function(x, g) {
    if (typeof x == "string")
      if (g) {
        var M = O(g.as, g.crossOrigin);
        d.d.m(x, {
          as: typeof g.as == "string" && g.as !== "script" ? g.as : void 0,
          crossOrigin: M,
          integrity: typeof g.integrity == "string" ? g.integrity : void 0,
          nonce: typeof g.nonce == "string" ? g.nonce : void 0,
          fetchPriority: typeof g.fetchPriority == "string" ? g.fetchPriority : void 0
        });
      } else d.d.m(x);
  }, it.requestFormReset = function(x) {
    d.d.r(x);
  }, it.unstable_batchedUpdates = function(x, g) {
    return x(g);
  }, it.useFormState = function(x, g, M) {
    return A.H.useFormState(x, g, M);
  }, it.useFormStatus = function() {
    return A.H.useHostTransitionStatus();
  }, it.version = "19.3.1", it;
}
var Sv;
function Ay() {
  if (Sv) return Us.exports;
  Sv = 1;
  function o() {
    if (!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ > "u" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE != "function"))
      try {
        __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(o);
      } catch (U) {
        console.error(U);
      }
  }
  return o(), Us.exports = xy(), Us.exports;
}
var bv;
function jy() {
  if (bv) return vu;
  bv = 1;
  var o = zy(), U = Gs(), z = Ay();
  function d(l) {
    var t = "https://react.dev/errors/" + l;
    if (1 < arguments.length) {
      t += "?args[]=" + encodeURIComponent(arguments[1]);
      for (var e = 2; e < arguments.length; e++)
        t += "&args[]=" + encodeURIComponent(arguments[e]);
    }
    return "Minified React error #" + l + "; visit " + t + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
  }
  function X(l) {
    return !(!l || l.nodeType !== 1 && l.nodeType !== 9 && l.nodeType !== 11);
  }
  function q(l) {
    for (var t = l, e = t; e && !e.alternate; )
      t = e, (t.flags & 4098) !== 0 && (l = t.return), e = t.return;
    for (; t.return; ) t = t.return;
    return t.tag === 3 ? l : null;
  }
  function Q(l) {
    if (l.tag === 13) {
      var t = l.memoizedState;
      if (t === null && (l = l.alternate, l !== null && (t = l.memoizedState)), t !== null) return t.dehydrated;
    }
    return null;
  }
  function C(l) {
    if (l.tag === 31) {
      var t = l.memoizedState;
      if (t === null && (l = l.alternate, l !== null && (t = l.memoizedState)), t !== null) return t.dehydrated;
    }
    return null;
  }
  function A(l) {
    if (q(l) !== l)
      throw Error(d(188));
  }
  function O(l) {
    var t = l.alternate;
    if (!t) {
      if (t = q(l), t === null) throw Error(d(188));
      return t !== l ? null : l;
    }
    for (var e = l, a = t; ; ) {
      var n = e.return;
      if (n === null) break;
      var u = n.alternate;
      if (u === null) {
        if (a = n.return, a !== null) {
          e = a;
          continue;
        }
        break;
      }
      if (n.child === u.child) {
        for (u = n.child; u; ) {
          if (u === e) return A(n), l;
          if (u === a) return A(n), t;
          u = u.sibling;
        }
        throw Error(d(188));
      }
      if (e.return !== a.return) e = n, a = u;
      else {
        for (var i = !1, c = n.child; c; ) {
          if (c === e) {
            i = !0, e = n, a = u;
            break;
          }
          if (c === a) {
            i = !0, a = n, e = u;
            break;
          }
          c = c.sibling;
        }
        if (!i) {
          for (c = u.child; c; ) {
            if (c === e) {
              i = !0, e = u, a = n;
              break;
            }
            if (c === a) {
              i = !0, a = u, e = n;
              break;
            }
            c = c.sibling;
          }
          if (!i) throw Error(d(189));
        }
      }
      if (e.alternate !== a) throw Error(d(190));
    }
    if (e.tag !== 3) throw Error(d(188));
    return e.stateNode.current === e ? l : t;
  }
  function x(l) {
    var t = l.tag;
    if (t === 5 || t === 26 || t === 27 || t === 6) return l;
    for (l = l.child; l !== null; ) {
      if (t = x(l), t !== null) return t;
      l = l.sibling;
    }
    return null;
  }
  function g(l, t, e, a, n, u) {
    for (; l !== null; ) {
      if ((l.tag === 5 || l.tag === 27 || l.tag === 6) && e(l, a, n, u) || (l.tag !== 22 || l.memoizedState === null) && (t || l.tag !== 5 && l.tag !== 27) && g(
        l.child,
        t,
        e,
        a,
        n,
        u
      ))
        return !0;
      l = l.sibling;
    }
    return !1;
  }
  function M(l) {
    for (l = l.return; l !== null; ) {
      if (l.tag === 3 || l.tag === 5 || l.tag === 27) return l;
      l = l.return;
    }
    return null;
  }
  function B(l) {
    var t = !1;
    for (l = l.return; l !== null && (l.tag === 4 && (t = !0), !(l.tag === 3 || l.tag === 5 || l.tag === 27)); )
      l = l.return;
    return t;
  }
  function sl(l) {
    var t = [null, null], e = M(l);
    return e === null || vl(
      t,
      l,
      e.child,
      { foundSelf: !1 }
    ), t;
  }
  function vl(l, t, e, a) {
    for (; e !== null; ) {
      if (e === t) a.foundSelf = !0;
      else if (e.tag === 5 || e.tag === 27 || e.tag === 6) {
        if (a.foundSelf) return l[1] = e, !0;
        l[0] = e;
      } else if ((e.tag !== 22 || e.memoizedState === null) && vl(
        l,
        t,
        e.child,
        a
      ))
        return !0;
      e = e.sibling;
    }
    return !1;
  }
  function tl(l) {
    switch (l.tag) {
      case 5:
      case 27:
      case 6:
        return l.stateNode;
      case 3:
        return l.stateNode.containerInfo;
      default:
        throw Error(d(559));
    }
  }
  var Rl = null, Ol = null;
  function ct(l, t, e) {
    return l === e ? !0 : l === t ? (Rl = l, !0) : !1;
  }
  function N(l, t, e) {
    return l === e ? (Ol = l, !1) : l === t ? (Ol !== null && (Rl = l), !0) : !1;
  }
  function Nl(l) {
    if (l === null) return null;
    do
      l = l === null ? null : l.return;
    while (l && l.tag !== 5 && l.tag !== 27 && l.tag !== 3);
    return l || null;
  }
  function Zl(l, t, e) {
    for (var a = 0, n = l; n; n = e(n)) a++;
    n = 0;
    for (var u = t; u; u = e(u)) n++;
    for (; 0 < a - n; ) l = e(l), a--;
    for (; 0 < n - a; ) t = e(t), n--;
    for (; a--; ) {
      if (l === t || t !== null && l === t.alternate)
        return l;
      l = e(l), t = e(t);
    }
    return null;
  }
  var I = Object.assign, L = /* @__PURE__ */ Symbol.for("react.element"), Cl = /* @__PURE__ */ Symbol.for("react.transitional.element"), Bl = /* @__PURE__ */ Symbol.for("react.portal"), Kl = /* @__PURE__ */ Symbol.for("react.fragment"), Ml = /* @__PURE__ */ Symbol.for("react.strict_mode"), Jl = /* @__PURE__ */ Symbol.for("react.profiler"), Il = /* @__PURE__ */ Symbol.for("react.consumer"), al = /* @__PURE__ */ Symbol.for("react.context"), R = /* @__PURE__ */ Symbol.for("react.forward_ref"), K = /* @__PURE__ */ Symbol.for("react.suspense"), J = /* @__PURE__ */ Symbol.for("react.suspense_list"), Sl = /* @__PURE__ */ Symbol.for("react.memo"), rl = /* @__PURE__ */ Symbol.for("react.lazy"), pt = /* @__PURE__ */ Symbol.for("react.activity"), D = /* @__PURE__ */ Symbol.for("react.legacy_hidden"), bl = /* @__PURE__ */ Symbol.for("react.memo_cache_sentinel"), m = /* @__PURE__ */ Symbol.for("react.view_transition"), _ = /* @__PURE__ */ Symbol.for("react.recoverable"), w = Symbol.iterator;
  function V(l) {
    return l === null || typeof l != "object" ? null : (l = w && l[w] || l["@@iterator"], typeof l == "function" ? l : null);
  }
  var ol = /* @__PURE__ */ Symbol.for("react.client.reference");
  function dl(l) {
    if (l == null) return null;
    if (typeof l == "function")
      return l.$$typeof === ol ? null : l.displayName || l.name || null;
    if (typeof l == "string") return l;
    switch (l) {
      case Kl:
        return "Fragment";
      case Jl:
        return "Profiler";
      case Ml:
        return "StrictMode";
      case K:
        return "Suspense";
      case J:
        return "SuspenseList";
      case pt:
        return "Activity";
      case m:
        return "ViewTransition";
    }
    if (typeof l == "object")
      switch (l.$$typeof) {
        case Bl:
          return "Portal";
        case al:
          return l.displayName || "Context";
        case Il:
          return (l._context.displayName || "Context") + ".Consumer";
        case R:
          var t = l.render;
          return l = l.displayName, l || (l = t.displayName || t.name || "", l = l !== "" ? "ForwardRef(" + l + ")" : "ForwardRef"), l;
        case Sl:
          return t = l.displayName || null, t !== null ? t : dl(l.type) || "Memo";
        case rl:
          t = l._payload, l = l._init;
          try {
            return dl(l(t));
          } catch {
          }
      }
    return null;
  }
  var hl = Array.isArray, G = U.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, F = z.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, ce = {
    pending: !1,
    data: null,
    method: null,
    action: null
  }, Ji = [], Na = -1;
  function $t(l) {
    return { current: l };
  }
  function Pl(l) {
    0 > Na || (l.current = Ji[Na], Ji[Na] = null, Na--);
  }
  function xl(l, t) {
    Na++, Ji[Na] = l.current, l.current = t;
  }
  var kt = $t(null), bn = $t(null), _e = $t(null), yu = $t(null);
  function gu(l, t) {
    switch (xl(_e, t), xl(bn, l), xl(kt, null), t.nodeType) {
      case 9:
      case 11:
        l = (l = t.documentElement) && (l = l.namespaceURI) ? pm(l) : 0;
        break;
      default:
        if (l = t.tagName, t = t.namespaceURI)
          t = pm(t), l = Tm(t, l);
        else
          switch (l) {
            case "svg":
              l = 1;
              break;
            case "math":
              l = 2;
              break;
            default:
              l = 0;
          }
    }
    Pl(kt), xl(kt, l);
  }
  function _a() {
    Pl(kt), Pl(bn), Pl(_e);
  }
  function $i(l) {
    var t = l.memoizedState;
    t !== null && (dn._currentValue = t.memoizedState, xl(yu, l)), t = kt.current;
    var e = Tm(t, l.type);
    t !== e && (xl(bn, l), xl(kt, e));
  }
  function Su(l) {
    bn.current === l && (Pl(kt), Pl(bn)), yu.current === l && (Pl(yu), dn._currentValue = ce);
  }
  var ki, ws;
  function ze(l) {
    if (ki === void 0)
      try {
        throw Error();
      } catch (e) {
        var t = e.stack.trim().match(/\n( *(at )?)/);
        ki = t && t[1] || "", ws = -1 < e.stack.indexOf(`
    at`) ? " (<anonymous>)" : -1 < e.stack.indexOf("@") ? "@unknown:0:0" : "";
      }
    return `
` + ki + l + ws;
  }
  var Fi = !1;
  function Wi(l, t) {
    if (!l || Fi) return "";
    Fi = !0;
    var e = Error.prepareStackTrace;
    Error.prepareStackTrace = void 0;
    try {
      var a = {
        DetermineComponentFrameRoot: function() {
          try {
            if (t) {
              var E = function() {
                throw Error();
              };
              if (Object.defineProperty(E.prototype, "props", {
                set: function() {
                  throw Error();
                }
              }), typeof Reflect == "object" && Reflect.construct) {
                try {
                  Reflect.construct(E, []);
                } catch (j) {
                  var v = j;
                }
                Reflect.construct(l, [], E);
              } else {
                try {
                  E.call();
                } catch (j) {
                  v = j;
                }
                E = !1;
                try {
                  var b = Object.getOwnPropertyDescriptor(
                    l.prototype,
                    "props"
                  );
                  Object.defineProperty(l.prototype, "props", {
                    configurable: !0,
                    set: function() {
                      throw Error();
                    }
                  }), E = !0, new l();
                } finally {
                  E && (b !== void 0 ? Object.defineProperty(l.prototype, "props", b) : delete l.prototype.props);
                }
              }
            } else {
              try {
                throw Error();
              } catch (j) {
                v = j;
              }
              (E = l()) && typeof E.catch == "function" && E.catch(function() {
              });
            }
          } catch (j) {
            if (j && v && typeof j.stack == "string")
              return [j.stack, v.stack];
          }
          return [null, null];
        }
      };
      a.DetermineComponentFrameRoot.displayName = "DetermineComponentFrameRoot";
      var n = Object.getOwnPropertyDescriptor(
        a.DetermineComponentFrameRoot,
        "name"
      );
      n && n.configurable && Object.defineProperty(
        a.DetermineComponentFrameRoot,
        "name",
        { value: "DetermineComponentFrameRoot" }
      );
      var u = a.DetermineComponentFrameRoot(), i = u[0], c = u[1];
      if (i && c) {
        var s = i.split(`
`), y = c.split(`
`);
        for (n = a = 0; a < s.length && !s[a].includes("DetermineComponentFrameRoot"); )
          a++;
        for (; n < y.length && !y[n].includes(
          "DetermineComponentFrameRoot"
        ); )
          n++;
        if (a === s.length || n === y.length)
          for (a = s.length - 1, n = y.length - 1; 1 <= a && 0 <= n && s[a] !== y[n]; )
            n--;
        for (; 1 <= a && 0 <= n; a--, n--)
          if (s[a] !== y[n]) {
            if (a !== 1 || n !== 1)
              do
                if (a--, n--, 0 > n || s[a] !== y[n]) {
                  var p = `
` + s[a].replace(" at new ", " at ");
                  return l.displayName && p.includes("<anonymous>") && (p = p.replace("<anonymous>", l.displayName)), p;
                }
              while (1 <= a && 0 <= n);
            break;
          }
      }
    } finally {
      Fi = !1, Error.prepareStackTrace = e;
    }
    return (e = l ? l.displayName || l.name : "") ? ze(e) : "";
  }
  function Ov(l, t) {
    switch (l.tag) {
      case 26:
      case 27:
      case 5:
        return ze(l.type);
      case 16:
        return ze("Lazy");
      case 13:
        return l.child !== t && t !== null ? ze("Suspense Fallback") : ze("Suspense");
      case 19:
        return ze("SuspenseList");
      case 0:
      case 15:
        return Wi(l.type, !1);
      case 11:
        return Wi(l.type.render, !1);
      case 1:
        return Wi(l.type, !0);
      case 31:
        return ze("Activity");
      case 30:
        return ze("ViewTransition");
      default:
        return "";
    }
  }
  function Xs(l) {
    try {
      var t = "", e = null;
      do
        t += Ov(l, e), e = l, l = l.return;
      while (l);
      return t;
    } catch (a) {
      return `
Error generating stack: ` + a.message + `
` + a.stack;
    }
  }
  var Ii = Object.prototype.hasOwnProperty, Pi = o.unstable_scheduleCallback, lc = o.unstable_cancelCallback, xv = o.unstable_shouldYield, Av = o.unstable_requestPaint, Tt = o.unstable_now, jv = o.unstable_getCurrentPriorityLevel, Qs = o.unstable_ImmediatePriority, Vs = o.unstable_UserBlockingPriority, bu = o.unstable_NormalPriority, Cv = o.unstable_LowPriority, Zs = o.unstable_IdlePriority, Dv = o.log, Rv = o.unstable_setDisableYieldValue, pn = null, Et = null;
  function Oe(l) {
    if (typeof Dv == "function" && Rv(l), Et && typeof Et.setStrictMode == "function")
      try {
        Et.setStrictMode(pn, l);
      } catch {
      }
  }
  var Nt = Math.clz32 ? Math.clz32 : Hv, Mv = Math.log, Uv = Math.LN2;
  function Hv(l) {
    return l >>>= 0, l === 0 ? 32 : 31 - (Mv(l) / Uv | 0) | 0;
  }
  var pu = 256, Tu = 262144, Eu = 4194304;
  function la(l) {
    var t = l & 42;
    if (t !== 0) return t;
    switch (l & -l) {
      case 1:
        return 1;
      case 2:
        return 2;
      case 4:
        return 4;
      case 8:
        return 8;
      case 16:
        return 16;
      case 32:
        return 32;
      case 64:
        return 64;
      case 128:
        return 128;
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
        return l & -l;
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
        return l & 3932160;
      case 4194304:
      case 8388608:
      case 16777216:
      case 33554432:
        return l & 62914560;
      case 67108864:
        return 67108864;
      case 134217728:
        return 134217728;
      case 268435456:
        return 268435456;
      case 536870912:
        return 536870912;
      case 1073741824:
        return 0;
      default:
        return l;
    }
  }
  function Nu(l, t, e) {
    var a = l.pendingLanes;
    if (a === 0) return 0;
    var n = 0, u = l.suspendedLanes, i = l.pingedLanes;
    l = l.warmLanes;
    var c = a & 134217727;
    return c !== 0 ? (a = c & ~u, a !== 0 ? n = la(a) : (i &= c, i !== 0 ? n = la(i) : e || (e = c & ~l, e !== 0 && (n = la(e))))) : (c = a & ~u, c !== 0 ? n = la(c) : i !== 0 ? n = la(i) : e || (e = a & ~l, e !== 0 && (n = la(e)))), n === 0 ? 0 : t !== 0 && t !== n && (t & u) === 0 && (u = n & -n, e = t & -t, u >= e || u === 32 && (e & 4194048) !== 0) ? t : n;
  }
  function Tn(l, t) {
    return (l.pendingLanes & ~(l.suspendedLanes & ~l.pingedLanes) & t) === 0;
  }
  function Ls(l, t) {
    (t & 8) !== 0 && (t |= t & 32);
    var e = l.entangledLanes;
    if (e !== 0)
      for (l = l.entanglements, e &= t; 0 < e; ) {
        var a = 31 - Nt(e), n = 1 << a;
        t |= l[a], e &= ~n;
      }
    return t;
  }
  function qv(l, t) {
    switch (l) {
      case 1:
      case 2:
      case 4:
      case 8:
      case 64:
        return t + 250;
      case 16:
      case 32:
      case 128:
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
        return t + 5e3;
      case 4194304:
      case 8388608:
      case 16777216:
      case 33554432:
        return -1;
      case 67108864:
      case 134217728:
      case 268435456:
      case 536870912:
      case 1073741824:
        return -1;
      default:
        return -1;
    }
  }
  function Ks() {
    var l = Eu;
    return Eu <<= 1, (Eu & 62914560) === 0 && (Eu = 4194304), l;
  }
  function tc(l) {
    for (var t = [], e = 0; 31 > e; e++) t.push(l);
    return t;
  }
  function En(l, t) {
    l.pendingLanes |= t, t !== 268435456 && (l.suspendedLanes = 0, l.pingedLanes = 0, l.warmLanes = 0);
  }
  function Bv(l, t, e, a, n, u) {
    var i = l.pendingLanes;
    l.pendingLanes = e, l.suspendedLanes = 0, l.pingedLanes = 0, l.warmLanes = 0, l.expiredLanes &= e, l.entangledLanes &= e, l.errorRecoveryDisabledLanes &= e, l.shellSuspendCounter = 0;
    var c = l.entanglements, s = l.expirationTimes, y = l.hiddenUpdates;
    for (e = i & ~e; 0 < e; ) {
      var p = 31 - Nt(e), E = 1 << p;
      c[p] = 0, s[p] = -1;
      var v = y[p];
      if (v !== null)
        for (y[p] = null, p = 0; p < v.length; p++) {
          var b = v[p];
          b !== null && (b.lane &= -536870913);
        }
      e &= ~E;
    }
    a !== 0 && Js(l, a, 0), u !== 0 && n === 0 && l.tag !== 0 && (l.suspendedLanes |= u & ~(i & ~t));
  }
  function Js(l, t, e) {
    l.pendingLanes |= t, l.suspendedLanes &= ~t;
    var a = 31 - Nt(t);
    l.entangledLanes |= t, l.entanglements[a] = l.entanglements[a] | 1073741824 | e & 261930;
  }
  function $s(l, t) {
    var e = l.entangledLanes |= t;
    for (l = l.entanglements; e; ) {
      var a = 31 - Nt(e), n = 1 << a;
      n & t | l[a] & t && (l[a] |= t), e &= ~n;
    }
  }
  function ks(l, t) {
    var e = t & -t;
    return e = (e & 42) !== 0 ? 1 : ec(e), (e & (l.suspendedLanes | t)) !== 0 ? 0 : e;
  }
  function ec(l) {
    switch (l) {
      case 2:
        l = 1;
        break;
      case 8:
        l = 4;
        break;
      case 32:
        l = 16;
        break;
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
      case 4194304:
      case 8388608:
      case 16777216:
      case 33554432:
        l = 128;
        break;
      case 268435456:
        l = 134217728;
        break;
      default:
        l = 0;
    }
    return l;
  }
  function ac(l) {
    return l &= -l, 2 < l ? 8 < l ? (l & 134217727) !== 0 ? 32 : 268435456 : 8 : 2;
  }
  function Fs() {
    var l = F.p;
    return l !== 0 ? l : (l = window.event, l === void 0 ? 32 : nv(l.type));
  }
  function Ws(l, t) {
    var e = F.p;
    try {
      return F.p = l, t();
    } finally {
      F.p = e;
    }
  }
  var fe = Math.random().toString(36).slice(2), lt = "__reactFiber$" + fe, mt = "__reactProps$" + fe, za = "__reactContainer$" + fe, Is = "__reactEvents$" + fe, Yv = "__reactListeners$" + fe, Gv = "__reactHandles$" + fe, Ps = "__reactResources$" + fe, Nn = "__reactMarker$" + fe, _u = "__reactLoad$" + fe;
  function zu(l) {
    delete l[lt], delete l[mt], delete l[Yv], delete l[Gv];
  }
  function ta(l) {
    var t;
    if (t = l[lt]) return t;
    for (var e = l.parentNode; e; ) {
      if (t = e[za] || e[lt]) {
        if (e = t.alternate, t.child !== null || e !== null && e.child !== null)
          for (l = Ym(l); l !== null; ) {
            if (e = l[lt]) return e;
            l = Ym(l);
          }
        return t;
      }
      l = e, e = l.parentNode;
    }
    return null;
  }
  function Oa(l) {
    if (l = l[lt] || l[za]) {
      var t = l.tag;
      if (t === 5 || t === 6 || t === 13 || t === 31 || t === 26 || t === 27 || t === 3)
        return l;
    }
    return null;
  }
  function _n(l) {
    var t = l.tag;
    if (t === 5 || t === 26 || t === 27 || t === 6) return l.stateNode;
    throw Error(d(33));
  }
  function xa(l) {
    var t = l[Ps];
    return t || (t = l[Ps] = { hoistableStyles: /* @__PURE__ */ new Map(), hoistableScripts: /* @__PURE__ */ new Map() }), t;
  }
  function $l(l) {
    l[Nn] = !0;
  }
  function lo(l) {
    l[_u] = void 0;
  }
  var to = /* @__PURE__ */ new Set(), eo = {};
  function ea(l, t) {
    Aa(l, t), Aa(l + "Capture", t);
  }
  function Aa(l, t) {
    for (eo[l] = t, l = 0; l < t.length; l++)
      to.add(t[l]);
  }
  var wv = RegExp(
    "^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$"
  ), ao = {}, no = {};
  function Xv(l) {
    return Ii.call(no, l) ? !0 : Ii.call(ao, l) ? !1 : wv.test(l) ? no[l] = !0 : (ao[l] = !0, !1);
  }
  var ml = !1;
  function uo() {
    var l = ml;
    return ml = !1, l;
  }
  function Ou(l, t, e) {
    if (Xv(t))
      if (e === null) l.removeAttribute(t);
      else {
        switch (typeof e) {
          case "undefined":
          case "function":
          case "symbol":
            l.removeAttribute(t);
            return;
          case "boolean":
            var a = t.toLowerCase().slice(0, 5);
            if (a !== "data-" && a !== "aria-") {
              l.removeAttribute(t);
              return;
            }
        }
        l.setAttribute(t, e);
      }
  }
  function xu(l, t, e) {
    if (e === null) l.removeAttribute(t);
    else {
      switch (typeof e) {
        case "undefined":
        case "function":
        case "symbol":
        case "boolean":
          l.removeAttribute(t);
          return;
      }
      l.setAttribute(t, e);
    }
  }
  function se(l, t, e, a) {
    if (a === null) l.removeAttribute(e);
    else {
      switch (typeof a) {
        case "undefined":
        case "function":
        case "symbol":
        case "boolean":
          l.removeAttribute(e);
          return;
      }
      l.setAttributeNS(t, e, a);
    }
  }
  function _t(l) {
    switch (typeof l) {
      case "bigint":
      case "boolean":
      case "number":
      case "string":
      case "undefined":
        return l;
      case "object":
        return l;
      default:
        return "";
    }
  }
  function io(l) {
    var t = l.type;
    return (l = l.nodeName) && l.toLowerCase() === "input" && (t === "checkbox" || t === "radio");
  }
  function Qv(l, t, e) {
    var a = Object.getOwnPropertyDescriptor(
      l.constructor.prototype,
      t
    );
    if (!l.hasOwnProperty(t) && typeof a < "u" && typeof a.get == "function" && typeof a.set == "function") {
      var n = a.get, u = a.set;
      return Object.defineProperty(l, t, {
        configurable: !0,
        get: function() {
          return n.call(this);
        },
        set: function(i) {
          e = "" + i, u.call(this, i);
        }
      }), Object.defineProperty(l, t, {
        enumerable: a.enumerable
      }), {
        getValue: function() {
          return e;
        },
        setValue: function(i) {
          e = "" + i;
        },
        stopTracking: function() {
          l._valueTracker = null, delete l[t];
        }
      };
    }
  }
  function nc(l) {
    if (!l._valueTracker) {
      var t = io(l) ? "checked" : "value";
      l._valueTracker = Qv(
        l,
        t,
        "" + l[t]
      );
    }
  }
  function co(l) {
    if (!l) return !1;
    var t = l._valueTracker;
    if (!t) return !0;
    var e = t.getValue(), a = "";
    return l && (a = io(l) ? l.checked ? "true" : "false" : l.value), l = a, l !== e ? (t.setValue(l), !0) : !1;
  }
  var Vv = /[\n"\\]/g;
  function Rt(l) {
    return l.replace(
      Vv,
      function(t) {
        return "\\" + t.charCodeAt(0).toString(16) + " ";
      }
    );
  }
  function uc(l, t, e, a, n, u, i, c) {
    l.name = "", i != null && typeof i != "function" && typeof i != "symbol" && typeof i != "boolean" ? l.type = i : l.removeAttribute("type"), t != null ? i === "number" ? (t === 0 && l.value === "" || l.value != t) && (l.value = "" + _t(t)) : l.value !== "" + _t(t) && (l.value = "" + _t(t)) : i !== "submit" && i !== "reset" || l.removeAttribute("value"), t != null ? i === "number" && l.value == t ? ic(l, _t(l.value)) : ic(l, _t(t)) : e != null ? ic(l, _t(e)) : a != null && l.removeAttribute("value"), n == null && u != null && (l.defaultChecked = !!u), n != null && (l.checked = n && typeof n != "function" && typeof n != "symbol"), c != null && typeof c != "function" && typeof c != "symbol" && typeof c != "boolean" ? l.name = "" + _t(c) : l.removeAttribute("name");
  }
  function fo(l, t, e, a, n, u, i, c) {
    if (u != null && typeof u != "function" && typeof u != "symbol" && typeof u != "boolean" && (l.type = u), t != null || e != null) {
      if (!(u !== "submit" && u !== "reset" || t != null)) {
        nc(l);
        return;
      }
      e = e != null ? "" + _t(e) : "", t = t != null ? "" + _t(t) : e, c || t === l.value || (l.value = t), l.defaultValue = t;
    }
    a = a ?? n, a = typeof a != "function" && typeof a != "symbol" && !!a, l.checked = c ? l.checked : !!a, l.defaultChecked = !!a, i != null && typeof i != "function" && typeof i != "symbol" && typeof i != "boolean" && (l.name = i), nc(l);
  }
  function ic(l, t) {
    l.defaultValue !== "" + t && (l.defaultValue = "" + t);
  }
  function ja(l, t, e, a) {
    if (l = l.options, t) {
      t = {};
      for (var n = 0; n < e.length; n++)
        t["$" + e[n]] = !0;
      for (e = 0; e < l.length; e++)
        n = t.hasOwnProperty("$" + l[e].value), l[e].selected !== n && (l[e].selected = n), n && a && (l[e].defaultSelected = !0);
    } else {
      for (e = "" + _t(e), t = null, n = 0; n < l.length; n++) {
        if (l[n].value === e) {
          l[n].selected = !0, a && (l[n].defaultSelected = !0);
          return;
        }
        t !== null || l[n].disabled || (t = l[n]);
      }
      t !== null && (t.selected = !0);
    }
  }
  function so(l, t, e) {
    if (t != null && (t = "" + _t(t), t !== l.value && (l.value = t), e == null)) {
      l.defaultValue !== t && (l.defaultValue = t);
      return;
    }
    l.defaultValue = e != null ? "" + _t(e) : "";
  }
  function oo(l, t, e, a) {
    if (t == null) {
      if (a != null) {
        if (e != null) throw Error(d(92));
        if (hl(a)) {
          if (1 < a.length) throw Error(d(93));
          a = a[0];
        }
        e = a;
      }
      e == null && (e = ""), t = e;
    }
    e = _t(t), l.defaultValue = e, a = l.textContent, a === e && a !== "" && a !== null && (l.value = a), nc(l);
  }
  function Ca(l, t) {
    if (t) {
      var e = l.firstChild;
      if (e && e === l.lastChild && e.nodeType === 3) {
        e.nodeValue = t;
        return;
      }
    }
    l.textContent = t;
  }
  var Zv = new Set(
    "animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp".split(
      " "
    )
  );
  function ro(l, t, e) {
    var a = t.indexOf("--") === 0;
    e == null || typeof e == "boolean" || e === "" ? a ? l.setProperty(t, "") : t === "float" ? l.cssFloat = "" : l[t] = "" : a ? l.setProperty(t, e) : typeof e != "number" || e === 0 || Zv.has(t) ? t === "float" ? l.cssFloat = e : l[t] = ("" + e).trim() : l[t] = e + "px";
  }
  function mo(l, t, e) {
    if (t != null && typeof t != "object")
      throw Error(d(62));
    if (l = l.style, e != null) {
      for (var a in e)
        !e.hasOwnProperty(a) || t != null && t.hasOwnProperty(a) || (a.indexOf("--") === 0 ? l.setProperty(a, "") : a === "float" ? l.cssFloat = "" : l[a] = "", ml = !0);
      for (var n in t)
        a = t[n], t.hasOwnProperty(n) && e[n] !== a && (ro(l, n, a), ml = !0);
    } else
      for (var u in t)
        t.hasOwnProperty(u) && ro(l, u, t[u]);
  }
  function cc(l) {
    if (l.indexOf("-") === -1) return !1;
    switch (l) {
      case "annotation-xml":
      case "color-profile":
      case "font-face":
      case "font-face-src":
      case "font-face-uri":
      case "font-face-format":
      case "font-face-name":
      case "missing-glyph":
        return !1;
      default:
        return !0;
    }
  }
  var Lv = /* @__PURE__ */ new Map([
    ["acceptCharset", "accept-charset"],
    ["htmlFor", "for"],
    ["httpEquiv", "http-equiv"],
    ["crossOrigin", "crossorigin"],
    ["accentHeight", "accent-height"],
    ["alignmentBaseline", "alignment-baseline"],
    ["arabicForm", "arabic-form"],
    ["baselineShift", "baseline-shift"],
    ["capHeight", "cap-height"],
    ["clipPath", "clip-path"],
    ["clipRule", "clip-rule"],
    ["colorInterpolation", "color-interpolation"],
    ["colorInterpolationFilters", "color-interpolation-filters"],
    ["colorProfile", "color-profile"],
    ["colorRendering", "color-rendering"],
    ["dominantBaseline", "dominant-baseline"],
    ["enableBackground", "enable-background"],
    ["fillOpacity", "fill-opacity"],
    ["fillRule", "fill-rule"],
    ["floodColor", "flood-color"],
    ["floodOpacity", "flood-opacity"],
    ["fontFamily", "font-family"],
    ["fontSize", "font-size"],
    ["fontSizeAdjust", "font-size-adjust"],
    ["fontStretch", "font-stretch"],
    ["fontStyle", "font-style"],
    ["fontVariant", "font-variant"],
    ["fontWeight", "font-weight"],
    ["glyphName", "glyph-name"],
    ["glyphOrientationHorizontal", "glyph-orientation-horizontal"],
    ["glyphOrientationVertical", "glyph-orientation-vertical"],
    ["horizAdvX", "horiz-adv-x"],
    ["horizOriginX", "horiz-origin-x"],
    ["imageRendering", "image-rendering"],
    ["letterSpacing", "letter-spacing"],
    ["lightingColor", "lighting-color"],
    ["markerEnd", "marker-end"],
    ["markerMid", "marker-mid"],
    ["markerStart", "marker-start"],
    ["maskType", "mask-type"],
    ["overlinePosition", "overline-position"],
    ["overlineThickness", "overline-thickness"],
    ["paintOrder", "paint-order"],
    ["panose-1", "panose-1"],
    ["pointerEvents", "pointer-events"],
    ["renderingIntent", "rendering-intent"],
    ["shapeRendering", "shape-rendering"],
    ["stopColor", "stop-color"],
    ["stopOpacity", "stop-opacity"],
    ["strikethroughPosition", "strikethrough-position"],
    ["strikethroughThickness", "strikethrough-thickness"],
    ["strokeDasharray", "stroke-dasharray"],
    ["strokeDashoffset", "stroke-dashoffset"],
    ["strokeLinecap", "stroke-linecap"],
    ["strokeLinejoin", "stroke-linejoin"],
    ["strokeMiterlimit", "stroke-miterlimit"],
    ["strokeOpacity", "stroke-opacity"],
    ["strokeWidth", "stroke-width"],
    ["textAnchor", "text-anchor"],
    ["textDecoration", "text-decoration"],
    ["textRendering", "text-rendering"],
    ["transformOrigin", "transform-origin"],
    ["underlinePosition", "underline-position"],
    ["underlineThickness", "underline-thickness"],
    ["unicodeBidi", "unicode-bidi"],
    ["unicodeRange", "unicode-range"],
    ["unitsPerEm", "units-per-em"],
    ["vAlphabetic", "v-alphabetic"],
    ["vHanging", "v-hanging"],
    ["vIdeographic", "v-ideographic"],
    ["vMathematical", "v-mathematical"],
    ["vectorEffect", "vector-effect"],
    ["vertAdvY", "vert-adv-y"],
    ["vertOriginX", "vert-origin-x"],
    ["vertOriginY", "vert-origin-y"],
    ["wordSpacing", "word-spacing"],
    ["writingMode", "writing-mode"],
    ["xmlnsXlink", "xmlns:xlink"],
    ["xHeight", "x-height"]
  ]), Kv = /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;
  function Au(l) {
    return Kv.test("" + l) ? "javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')" : l;
  }
  function Ft() {
  }
  var fc = null;
  function sc(l) {
    return l = l.target || l.srcElement || window, l.correspondingUseElement && (l = l.correspondingUseElement), l.nodeType === 3 ? l.parentNode : l;
  }
  var Da = null, Ra = null;
  function vo(l) {
    var t = Oa(l);
    if (t && (l = t.stateNode)) {
      var e = l[mt] || null;
      l: switch (l = t.stateNode, t.type) {
        case "input":
          if (uc(
            l,
            e.value,
            e.defaultValue,
            e.defaultValue,
            e.checked,
            e.defaultChecked,
            e.type,
            e.name
          ), t = e.name, e.type === "radio" && t != null) {
            for (e = l; e.parentNode; ) e = e.parentNode;
            for (e = e.querySelectorAll(
              'input[name="' + Rt(
                "" + t
              ) + '"][type="radio"]'
            ), t = 0; t < e.length; t++) {
              var a = e[t];
              if (a !== l && a.form === l.form) {
                var n = a[mt] || null;
                if (!n) throw Error(d(90));
                uc(
                  a,
                  n.value,
                  n.defaultValue,
                  n.defaultValue,
                  n.checked,
                  n.defaultChecked,
                  n.type,
                  n.name
                );
              }
            }
            for (t = 0; t < e.length; t++)
              a = e[t], a.form === l.form && co(a);
          }
          break l;
        case "textarea":
          so(l, e.value, e.defaultValue);
          break l;
        case "select":
          t = e.value, t != null && ja(l, !!e.multiple, t, !1);
      }
    }
  }
  var oc = !1;
  function ho(l, t, e) {
    if (oc) return l(t, e);
    oc = !0;
    try {
      var a = l(t);
      return a;
    } finally {
      if (oc = !1, (Da !== null || Ra !== null) && (Ai(), Da && (t = Da, l = Ra, Ra = Da = null, vo(t), l)))
        for (t = 0; t < l.length; t++) vo(l[t]);
    }
  }
  function zn(l, t) {
    var e = l.stateNode;
    if (e === null) return null;
    var a = e[mt] || null;
    if (a === null) return null;
    e = a[t];
    l: switch (t) {
      case "onClick":
      case "onClickCapture":
      case "onDoubleClick":
      case "onDoubleClickCapture":
      case "onMouseDown":
      case "onMouseDownCapture":
      case "onMouseMove":
      case "onMouseMoveCapture":
      case "onMouseUp":
      case "onMouseUpCapture":
      case "onMouseEnter":
        (a = !a.disabled) || (l = l.type, a = !(l === "button" || l === "input" || l === "select" || l === "textarea")), l = !a;
        break l;
      default:
        l = !1;
    }
    if (l) return null;
    if (e && typeof e != "function")
      throw Error(
        d(231, t, typeof e)
      );
    return e;
  }
  var oe = !(typeof window > "u" || typeof window.document > "u" || typeof window.document.createElement > "u"), rc = !1;
  if (oe)
    try {
      var On = {};
      Object.defineProperty(On, "passive", {
        get: function() {
          rc = !0;
        }
      }), window.addEventListener("test", On, On), window.removeEventListener("test", On, On);
    } catch {
      rc = !1;
    }
  var xe = null, dc = null, ju = null;
  function yo() {
    if (ju) return ju;
    var l, t = dc, e = t.length, a, n = "value" in xe ? xe.value : xe.textContent, u = n.length;
    for (l = 0; l < e && t[l] === n[l]; l++) ;
    var i = e - l;
    for (a = 1; a <= i && t[e - a] === n[u - a]; a++) ;
    return ju = n.slice(l, 1 < a ? 1 - a : void 0);
  }
  function Cu(l) {
    var t = l.keyCode;
    return "charCode" in l ? (l = l.charCode, l === 0 && t === 13 && (l = 13)) : l = t, l === 10 && (l = 13), 32 <= l || l === 13 ? l : 0;
  }
  function Du() {
    return !0;
  }
  function go() {
    return !1;
  }
  function st(l) {
    function t(e, a, n, u, i) {
      this._reactName = e, this._targetInst = n, this.type = a, this.nativeEvent = u, this.target = i, this.currentTarget = null;
      for (var c in l)
        l.hasOwnProperty(c) && (e = l[c], this[c] = e ? e(u) : u[c]);
      return this.isDefaultPrevented = (u.defaultPrevented != null ? u.defaultPrevented : u.returnValue === !1) ? Du : go, this.isPropagationStopped = go, this;
    }
    return I(t.prototype, {
      preventDefault: function() {
        this.defaultPrevented = !0;
        var e = this.nativeEvent;
        e && (e.preventDefault ? e.preventDefault() : typeof e.returnValue != "unknown" && (e.returnValue = !1), this.isDefaultPrevented = Du);
      },
      stopPropagation: function() {
        var e = this.nativeEvent;
        e && (e.stopPropagation ? e.stopPropagation() : typeof e.cancelBubble != "unknown" && (e.cancelBubble = !0), this.isPropagationStopped = Du);
      },
      persist: function() {
      },
      isPersistent: Du
    }), t;
  }
  var Ae = {
    eventPhase: 0,
    bubbles: 0,
    cancelable: 0,
    timeStamp: function(l) {
      return l.timeStamp || Date.now();
    },
    defaultPrevented: 0,
    isTrusted: 0
  }, Ru = st(Ae), xn = I({}, Ae, { view: 0, detail: 0 }), Jv = st(xn), mc, vc, An, Mu = I({}, xn, {
    screenX: 0,
    screenY: 0,
    clientX: 0,
    clientY: 0,
    pageX: 0,
    pageY: 0,
    ctrlKey: 0,
    shiftKey: 0,
    altKey: 0,
    metaKey: 0,
    getModifierState: yc,
    button: 0,
    buttons: 0,
    relatedTarget: function(l) {
      return l.relatedTarget === void 0 ? l.fromElement === l.srcElement ? l.toElement : l.fromElement : l.relatedTarget;
    },
    movementX: function(l) {
      return "movementX" in l ? l.movementX : (l !== An && (An && l.type === "mousemove" ? (mc = l.screenX - An.screenX, vc = l.screenY - An.screenY) : vc = mc = 0, An = l), mc);
    },
    movementY: function(l) {
      return "movementY" in l ? l.movementY : vc;
    }
  }), So = st(Mu), $v = I({}, Mu, { dataTransfer: 0 }), kv = st($v), Fv = I({}, xn, { relatedTarget: 0 }), hc = st(Fv), Wv = I({}, Ae, {
    animationName: 0,
    elapsedTime: 0,
    pseudoElement: 0
  }), Iv = st(Wv), Pv = I({}, Ae, {
    clipboardData: function(l) {
      return "clipboardData" in l ? l.clipboardData : window.clipboardData;
    }
  }), lh = st(Pv), th = I({}, Ae, { data: 0 }), bo = st(th), eh = {
    Esc: "Escape",
    Spacebar: " ",
    Left: "ArrowLeft",
    Up: "ArrowUp",
    Right: "ArrowRight",
    Down: "ArrowDown",
    Del: "Delete",
    Win: "OS",
    Menu: "ContextMenu",
    Apps: "ContextMenu",
    Scroll: "ScrollLock",
    MozPrintableKey: "Unidentified"
  }, ah = {
    8: "Backspace",
    9: "Tab",
    12: "Clear",
    13: "Enter",
    16: "Shift",
    17: "Control",
    18: "Alt",
    19: "Pause",
    20: "CapsLock",
    27: "Escape",
    32: " ",
    33: "PageUp",
    34: "PageDown",
    35: "End",
    36: "Home",
    37: "ArrowLeft",
    38: "ArrowUp",
    39: "ArrowRight",
    40: "ArrowDown",
    45: "Insert",
    46: "Delete",
    112: "F1",
    113: "F2",
    114: "F3",
    115: "F4",
    116: "F5",
    117: "F6",
    118: "F7",
    119: "F8",
    120: "F9",
    121: "F10",
    122: "F11",
    123: "F12",
    144: "NumLock",
    145: "ScrollLock",
    224: "Meta"
  }, nh = {
    Alt: "altKey",
    Control: "ctrlKey",
    Meta: "metaKey",
    Shift: "shiftKey"
  };
  function uh(l) {
    var t = this.nativeEvent;
    return t.getModifierState ? t.getModifierState(l) : (l = nh[l]) ? !!t[l] : !1;
  }
  function yc() {
    return uh;
  }
  var ih = I({}, xn, {
    key: function(l) {
      if (l.key) {
        var t = eh[l.key] || l.key;
        if (t !== "Unidentified") return t;
      }
      return l.type === "keypress" ? (l = Cu(l), l === 13 ? "Enter" : String.fromCharCode(l)) : l.type === "keydown" || l.type === "keyup" ? ah[l.keyCode] || "Unidentified" : "";
    },
    code: 0,
    location: 0,
    ctrlKey: 0,
    shiftKey: 0,
    altKey: 0,
    metaKey: 0,
    repeat: 0,
    locale: 0,
    getModifierState: yc,
    charCode: function(l) {
      return l.type === "keypress" ? Cu(l) : 0;
    },
    keyCode: function(l) {
      return l.type === "keydown" || l.type === "keyup" ? l.keyCode : 0;
    },
    which: function(l) {
      return l.type === "keypress" ? Cu(l) : l.type === "keydown" || l.type === "keyup" ? l.keyCode : 0;
    }
  }), ch = st(ih), fh = I({}, Mu, {
    pointerId: 0,
    width: 0,
    height: 0,
    pressure: 0,
    tangentialPressure: 0,
    tiltX: 0,
    tiltY: 0,
    twist: 0,
    pointerType: 0,
    isPrimary: 0
  }), po = st(fh), sh = I({}, Ae, { submitter: 0 }), oh = st(sh), rh = I({}, xn, {
    touches: 0,
    targetTouches: 0,
    changedTouches: 0,
    altKey: 0,
    metaKey: 0,
    ctrlKey: 0,
    shiftKey: 0,
    getModifierState: yc
  }), dh = st(rh), mh = I({}, Ae, {
    propertyName: 0,
    elapsedTime: 0,
    pseudoElement: 0
  }), vh = st(mh), hh = I({}, Mu, {
    deltaX: function(l) {
      return "deltaX" in l ? l.deltaX : "wheelDeltaX" in l ? -l.wheelDeltaX : 0;
    },
    deltaY: function(l) {
      return "deltaY" in l ? l.deltaY : "wheelDeltaY" in l ? -l.wheelDeltaY : "wheelDelta" in l ? -l.wheelDelta : 0;
    },
    deltaZ: 0,
    deltaMode: 0
  }), yh = st(hh), gh = I({}, Ae, {
    newState: 0,
    oldState: 0,
    source: 0
  }), Sh = st(gh), bh = [9, 13, 27, 32], gc = oe && "CompositionEvent" in window, jn = null;
  oe && "documentMode" in document && (jn = document.documentMode);
  var ph = oe && "TextEvent" in window && !jn, To = oe && (!gc || jn && 8 < jn && 11 >= jn), Eo = " ", No = !1;
  function _o(l, t) {
    switch (l) {
      case "keyup":
        return bh.indexOf(t.keyCode) !== -1;
      case "keydown":
        return t.keyCode !== 229;
      case "keypress":
      case "mousedown":
      case "focusout":
        return !0;
      default:
        return !1;
    }
  }
  function zo(l) {
    return l = l.detail, typeof l == "object" && "data" in l ? l.data : null;
  }
  var Ma = !1;
  function Th(l, t) {
    switch (l) {
      case "compositionend":
        return zo(t);
      case "keypress":
        return t.which !== 32 ? null : (No = !0, Eo);
      case "textInput":
        return l = t.data, l === Eo && No ? null : l;
      default:
        return null;
    }
  }
  function Eh(l, t) {
    if (Ma)
      return l === "compositionend" || !gc && _o(l, t) ? (l = yo(), ju = dc = xe = null, Ma = !1, l) : null;
    switch (l) {
      case "paste":
        return null;
      case "keypress":
        if (!(t.ctrlKey || t.altKey || t.metaKey) || t.ctrlKey && t.altKey) {
          if (t.char && 1 < t.char.length)
            return t.char;
          if (t.which) return String.fromCharCode(t.which);
        }
        return null;
      case "compositionend":
        return To && t.locale !== "ko" ? null : t.data;
      default:
        return null;
    }
  }
  var Nh = {
    color: !0,
    date: !0,
    datetime: !0,
    "datetime-local": !0,
    email: !0,
    month: !0,
    number: !0,
    password: !0,
    range: !0,
    search: !0,
    tel: !0,
    text: !0,
    time: !0,
    url: !0,
    week: !0
  };
  function Oo(l) {
    var t = l && l.nodeName && l.nodeName.toLowerCase();
    return t === "input" ? !!Nh[l.type] : t === "textarea";
  }
  function xo(l, t, e, a) {
    Da ? Ra ? Ra.push(a) : Ra = [a] : Da = a, t = Ui(t, "onChange"), 0 < t.length && (e = new Ru(
      "onChange",
      "change",
      null,
      e,
      a
    ), l.push({ event: e, listeners: t }));
  }
  var Cn = null, Dn = null;
  function _h(l) {
    vm(l, 0);
  }
  function Uu(l) {
    var t = _n(l);
    if (co(t)) return l;
  }
  function Ao(l, t) {
    if (l === "change") return t;
  }
  var jo = !1;
  if (oe) {
    var Sc;
    if (oe) {
      var bc = "oninput" in document;
      if (!bc) {
        var Co = document.createElement("div");
        Co.setAttribute("oninput", "return;"), bc = typeof Co.oninput == "function";
      }
      Sc = bc;
    } else Sc = !1;
    jo = Sc && (!document.documentMode || 9 < document.documentMode);
  }
  function Do() {
    Cn && (Cn.detachEvent("onpropertychange", Ro), Dn = Cn = null);
  }
  function Ro(l) {
    if (l.propertyName === "value" && Uu(Dn)) {
      var t = [];
      xo(
        t,
        Dn,
        l,
        sc(l)
      ), ho(_h, t);
    }
  }
  function zh(l, t, e) {
    l === "focusin" ? (Do(), Cn = t, Dn = e, Cn.attachEvent("onpropertychange", Ro)) : l === "focusout" && Do();
  }
  function Oh(l) {
    if (l === "selectionchange" || l === "keyup" || l === "keydown")
      return Uu(Dn);
  }
  function xh(l, t) {
    if (l === "click") return Uu(t);
  }
  function Ah(l, t) {
    if (l === "input" || l === "change")
      return Uu(t);
  }
  function jh(l, t) {
    return l === t && (l !== 0 || 1 / l === 1 / t) || l !== l && t !== t;
  }
  var zt = typeof Object.is == "function" ? Object.is : jh;
  function Rn(l, t) {
    if (zt(l, t)) return !0;
    if (typeof l != "object" || l === null || typeof t != "object" || t === null)
      return !1;
    var e = Object.keys(l), a = Object.keys(t);
    if (e.length !== a.length) return !1;
    for (a = 0; a < e.length; a++) {
      var n = e[a];
      if (!Ii.call(t, n) || !zt(l[n], t[n]))
        return !1;
    }
    return !0;
  }
  function pc(l) {
    if (l = l || (typeof document < "u" ? document : void 0), typeof l > "u") return null;
    try {
      return l.activeElement || l.body;
    } catch {
      return l.body;
    }
  }
  function Mo(l) {
    for (; l && l.firstChild; ) l = l.firstChild;
    return l;
  }
  function Uo(l, t) {
    var e = Mo(l);
    l = 0;
    for (var a; e; ) {
      if (e.nodeType === 3) {
        if (a = l + e.textContent.length, l <= t && a >= t)
          return { node: e, offset: t - l };
        l = a;
      }
      l: {
        for (; e; ) {
          if (e.nextSibling) {
            e = e.nextSibling;
            break l;
          }
          e = e.parentNode;
        }
        e = void 0;
      }
      e = Mo(e);
    }
  }
  function Ho(l, t) {
    return l && t ? l === t ? !0 : l && l.nodeType === 3 ? !1 : t && t.nodeType === 3 ? Ho(l, t.parentNode) : "contains" in l ? l.contains(t) : l.compareDocumentPosition ? !!(l.compareDocumentPosition(t) & 16) : !1 : !1;
  }
  function qo(l) {
    l = l != null && l.ownerDocument != null && l.ownerDocument.defaultView != null ? l.ownerDocument.defaultView : window;
    for (var t = pc(l.document); t instanceof l.HTMLIFrameElement; ) {
      try {
        var e = typeof t.contentWindow.location.href == "string";
      } catch {
        e = !1;
      }
      if (e) l = t.contentWindow;
      else break;
      t = pc(l.document);
    }
    return t;
  }
  function Tc(l) {
    var t = l && l.nodeName && l.nodeName.toLowerCase();
    return t && (t === "input" && (l.type === "text" || l.type === "search" || l.type === "tel" || l.type === "url" || l.type === "password") || t === "textarea" || l.contentEditable === "true");
  }
  var Ch = oe && "documentMode" in document && 11 >= document.documentMode, Ua = null, Ec = null, Mn = null, Nc = !1;
  function Bo(l, t, e) {
    var a = e.window === e ? e.document : e.nodeType === 9 ? e : e.ownerDocument;
    Nc || Ua == null || Ua !== pc(a) || (a = Ua, "selectionStart" in a && Tc(a) ? a = { start: a.selectionStart, end: a.selectionEnd } : (a = (a.ownerDocument && a.ownerDocument.defaultView || window).getSelection(), a = {
      anchorNode: a.anchorNode,
      anchorOffset: a.anchorOffset,
      focusNode: a.focusNode,
      focusOffset: a.focusOffset
    }), Mn && Rn(Mn, a) || (Mn = a, a = Ui(Ec, "onSelect"), 0 < a.length && (t = new Ru(
      "onSelect",
      "select",
      null,
      t,
      e
    ), l.push({ event: t, listeners: a }), t.target = Ua)));
  }
  function aa(l, t) {
    var e = {};
    return e[l.toLowerCase()] = t.toLowerCase(), e["Webkit" + l] = "webkit" + t, e["Moz" + l] = "moz" + t, e;
  }
  var Ha = {
    animationend: aa("Animation", "AnimationEnd"),
    animationiteration: aa("Animation", "AnimationIteration"),
    animationstart: aa("Animation", "AnimationStart"),
    transitionrun: aa("Transition", "TransitionRun"),
    transitionstart: aa("Transition", "TransitionStart"),
    transitioncancel: aa("Transition", "TransitionCancel"),
    transitionend: aa("Transition", "TransitionEnd")
  }, _c = {}, Yo = {};
  oe && (Yo = document.createElement("div").style, "AnimationEvent" in window || (delete Ha.animationend.animation, delete Ha.animationiteration.animation, delete Ha.animationstart.animation), "TransitionEvent" in window || delete Ha.transitionend.transition);
  function na(l) {
    if (_c[l]) return _c[l];
    if (!Ha[l]) return l;
    var t = Ha[l], e;
    for (e in t)
      if (t.hasOwnProperty(e) && e in Yo)
        return _c[l] = t[e];
    return l;
  }
  var Go = na("animationend"), wo = na("animationiteration"), Xo = na("animationstart"), Dh = na("transitionrun"), Rh = na("transitionstart"), Mh = na("transitioncancel"), Qo = na("transitionend"), Vo = /* @__PURE__ */ new Map(), zc = "abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error fullscreenChange fullscreenError gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(
    " "
  );
  zc.push("scrollEnd");
  function Qt(l, t) {
    Vo.set(l, t), ea(t, [l]);
  }
  var Uh = 0;
  function re(l, t) {
    if (l.name != null && l.name !== "auto") return l.name;
    if (t.autoName !== null) return t.autoName;
    l = Kt.identifierPrefix;
    var e = Uh++;
    return l = "_" + l + "t_" + e.toString(32) + "_", t.autoName = l;
  }
  function Zo(l) {
    if (l == null || typeof l == "string")
      return l;
    var t = null, e = tn;
    if (e !== null)
      for (var a = 0; a < e.length; a++) {
        var n = l[e[a]];
        if (n != null) {
          if (n === "none") return "none";
          t = t == null ? n : t + (" " + n);
        }
      }
    return t ?? l.default;
  }
  function de(l, t) {
    return l = Zo(l), t = Zo(t), t == null ? l === "auto" ? null : l : t === "auto" ? null : t;
  }
  var Hu = typeof reportError == "function" ? reportError : function(l) {
    if (typeof window == "object" && typeof window.ErrorEvent == "function") {
      var t = new window.ErrorEvent("error", {
        bubbles: !0,
        cancelable: !0,
        message: typeof l == "object" && l !== null && typeof l.message == "string" ? String(l.message) : String(l),
        error: l
      });
      if (!window.dispatchEvent(t)) return;
    } else if (typeof process == "object" && typeof process.emit == "function") {
      process.emit("uncaughtException", l);
      return;
    }
    console.error(l);
  }, Mt = [], qa = 0, Oc = 0;
  function qu() {
    for (var l = qa, t = Oc = qa = 0; t < l; ) {
      var e = Mt[t];
      Mt[t++] = null;
      var a = Mt[t];
      Mt[t++] = null;
      var n = Mt[t];
      Mt[t++] = null;
      var u = Mt[t];
      if (Mt[t++] = null, a !== null && n !== null) {
        var i = a.pending;
        i === null ? n.next = n : (n.next = i.next, i.next = n), a.pending = n;
      }
      u !== 0 && Lo(e, n, u);
    }
  }
  function Bu(l, t, e, a) {
    Mt[qa++] = l, Mt[qa++] = t, Mt[qa++] = e, Mt[qa++] = a, Oc |= a, l.lanes |= a, l = l.alternate, l !== null && (l.lanes |= a);
  }
  function xc(l, t, e, a) {
    return Bu(l, t, e, a), Yu(l);
  }
  function ua(l, t) {
    return Bu(l, null, null, t), Yu(l);
  }
  function Lo(l, t, e) {
    l.lanes |= e;
    var a = l.alternate;
    a !== null && (a.lanes |= e);
    for (var n = !1, u = l.return; u !== null; )
      u.childLanes |= e, a = u.alternate, a !== null && (a.childLanes |= e), u.tag === 22 && (l = u.stateNode, l === null || l._visibility & 1 || (n = !0)), l = u, u = u.return;
    return l.tag === 3 ? (u = l.stateNode, n && t !== null && (n = 31 - Nt(e), l = u.hiddenUpdates, a = l[n], a === null ? l[n] = [t] : a.push(t), t.lane = e | 536870912), u) : null;
  }
  function Yu(l) {
    if (50 < tu)
      throw tu = 0, xi = null, Error(d(185));
    for (var t = l.return; t !== null; )
      l = t, t = l.return;
    return l.tag === 3 ? l.stateNode : null;
  }
  var Ba = {};
  function Hh(l, t, e, a) {
    this.tag = l, this.key = e, this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null, this.index = 0, this.refCleanup = this.ref = null, this.pendingProps = t, this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null, this.mode = a, this.subtreeFlags = this.flags = 0, this.deletions = null, this.childLanes = this.lanes = 0, this.alternate = null;
  }
  function vt(l, t, e, a) {
    return new Hh(l, t, e, a);
  }
  function Ac(l) {
    return l = l.prototype, !(!l || !l.isReactComponent);
  }
  function me(l, t) {
    var e = l.alternate;
    return e === null ? (e = vt(
      l.tag,
      t,
      l.key,
      l.mode
    ), e.elementType = l.elementType, e.type = l.type, e.stateNode = l.stateNode, e.alternate = l, l.alternate = e) : (e.pendingProps = t, e.type = l.type, e.flags = 0, e.subtreeFlags = 0, e.deletions = null), e.flags = l.flags & 1206910976, e.childLanes = l.childLanes, e.lanes = l.lanes, e.child = l.child, e.memoizedProps = l.memoizedProps, e.memoizedState = l.memoizedState, e.updateQueue = l.updateQueue, t = l.dependencies, e.dependencies = t === null ? null : { lanes: t.lanes, firstContext: t.firstContext }, e.sibling = l.sibling, e.index = l.index, e.ref = l.ref, e.refCleanup = l.refCleanup, e;
  }
  function Ko(l, t) {
    l.flags &= 1206910978;
    var e = l.alternate;
    return e === null ? (l.childLanes = 0, l.lanes = t, l.child = null, l.subtreeFlags = 0, l.memoizedProps = null, l.memoizedState = null, l.updateQueue = null, l.dependencies = null, l.stateNode = null) : (l.childLanes = e.childLanes, l.lanes = e.lanes, l.child = e.child, l.subtreeFlags = 0, l.deletions = null, l.memoizedProps = e.memoizedProps, l.memoizedState = e.memoizedState, l.updateQueue = e.updateQueue, l.type = e.type, t = e.dependencies, l.dependencies = t === null ? null : {
      lanes: t.lanes,
      firstContext: t.firstContext
    }), l;
  }
  function Gu(l, t, e, a, n, u) {
    var i = 0;
    if (a = l, typeof a == "function") Ac(a) && (i = 1);
    else if (typeof a == "string")
      i = sy(
        l,
        e,
        kt.current
      ) ? 26 : l === "html" || l === "head" || l === "body" ? 27 : 5;
    else
      l: switch (a) {
        case pt:
          return l = vt(31, e, t, n), l.elementType = pt, l.lanes = u, l;
        case Kl:
          return ia(e.children, n, u, t);
        case Ml:
          i = 8, n |= 24;
          break;
        case Jl:
          return l = vt(12, e, t, n | 2), l.elementType = Jl, l.lanes = u, l;
        case K:
          return l = vt(13, e, t, n), l.elementType = K, l.lanes = u, l;
        case J:
          return l = vt(19, e, t, n), l.elementType = J, l.lanes = u, l;
        case D:
        case m:
          return l = n | 32, l = vt(30, e, t, l), l.elementType = m, l.lanes = u, l.stateNode = {
            autoName: null,
            paired: null,
            clones: null,
            ref: null
          }, l;
        default:
          if (typeof a == "object" && a !== null)
            switch (a.$$typeof) {
              case al:
                i = 10;
                break l;
              case Il:
                i = 9;
                break l;
              case R:
                i = 11;
                break l;
              case Sl:
                i = 14;
                break l;
              case rl:
                i = 16, a = null;
                break l;
            }
          i = 29, e = Error(
            d(130, l === null ? "null" : typeof l, "")
          ), a = null;
      }
    return t = vt(i, e, t, n), t.elementType = l, t.type = a, t.lanes = u, t;
  }
  function ia(l, t, e, a) {
    return l = vt(7, l, a, t), l.lanes = e, l;
  }
  function jc(l, t, e) {
    return l = vt(6, l, null, t), l.lanes = e, l;
  }
  function Jo(l) {
    var t = vt(18, null, null, 0);
    return t.stateNode = l, t;
  }
  function Cc(l, t, e) {
    return t = vt(
      4,
      l.children !== null ? l.children : [],
      l.key,
      t
    ), t.lanes = e, t.stateNode = {
      containerInfo: l.containerInfo,
      pendingChildren: null,
      implementation: l.implementation
    }, t;
  }
  var $o = /* @__PURE__ */ new WeakMap();
  function Ut(l, t) {
    if (typeof l == "object" && l !== null) {
      var e = $o.get(l);
      return e !== void 0 ? e : (t = {
        value: l,
        source: t,
        stack: Xs(t)
      }, $o.set(l, t), t);
    }
    return {
      value: l,
      source: t,
      stack: Xs(t)
    };
  }
  var Ya = [], Ga = 0, wu = null, Un = 0, Ht = [], qt = 0, je = null, Wt = 1, It = "";
  function ve(l, t) {
    Ya[Ga++] = Un, Ya[Ga++] = wu, wu = l, Un = t;
  }
  function ko(l, t, e) {
    Ht[qt++] = Wt, Ht[qt++] = It, Ht[qt++] = je, je = l;
    var a = Wt;
    l = It;
    var n = 32 - Nt(a) - 1;
    a &= ~(1 << n), e += 1;
    var u = 32 - Nt(t) + n;
    if (30 < u) {
      var i = n - n % 5;
      u = (a & (1 << i) - 1).toString(32), a >>= i, n -= i, Wt = 1 << 32 - Nt(t) + n | e << n | a, It = u + l;
    } else
      Wt = 1 << u | e << n | a, It = l;
  }
  function Xu(l) {
    l.return !== null && (ve(l, 1), ko(l, 1, 0));
  }
  function Dc(l) {
    for (; l === wu; )
      wu = Ya[--Ga], Ya[Ga] = null, Un = Ya[--Ga], Ya[Ga] = null;
    for (; l === je; )
      je = Ht[--qt], Ht[qt] = null, It = Ht[--qt], Ht[qt] = null, Wt = Ht[--qt], Ht[qt] = null;
  }
  function Fo(l, t) {
    Ht[qt++] = Wt, Ht[qt++] = It, Ht[qt++] = je, Wt = t.id, It = t.overflow, je = l;
  }
  var kl = null, Al = null, el = !1, Ce = null, Bt = !1, Rc = Error(d(519));
  function De(l) {
    var t = Error(
      d(
        418,
        1 < arguments.length && arguments[1] !== void 0 && arguments[1] ? "text" : "HTML",
        ""
      )
    );
    throw Hn(Ut(t, l)), Rc;
  }
  function Wo(l) {
    var t = l.stateNode, e = l.type, a = l.memoizedProps;
    switch (t[lt] = l, t[mt] = a, e) {
      case "dialog":
        ul("cancel", t), ul("close", t);
        break;
      case "iframe":
      case "object":
      case "embed":
        ul("load", t);
        break;
      case "video":
      case "audio":
        for (e = 0; e < au.length; e++)
          ul(au[e], t);
        break;
      case "source":
        ul("error", t);
        break;
      case "img":
      case "image":
      case "link":
        ul("error", t), ul("load", t);
        break;
      case "details":
        ul("toggle", t);
        break;
      case "input":
        ul("invalid", t), fo(
          t,
          a.value,
          a.defaultValue,
          a.checked,
          a.defaultChecked,
          a.type,
          a.name,
          !0
        );
        break;
      case "select":
        ul("invalid", t);
        break;
      case "textarea":
        ul("invalid", t), oo(t, a.value, a.defaultValue, a.children);
    }
    e = a.children, typeof e != "string" && typeof e != "number" && typeof e != "bigint" || t.textContent === "" + e || a.suppressHydrationWarning === !0 || Sm(t.textContent, e) ? (a.popover != null && (ul("beforetoggle", t), ul("toggle", t)), a.onScroll != null && ul("scroll", t), a.onScrollEnd != null && ul("scrollend", t), a.onClick != null && (t.onclick = Ft), t = !0) : t = !1, t || De(l, !0);
  }
  function Qu(l) {
    for (kl = l.return; kl; )
      switch (kl.tag) {
        case 5:
        case 31:
        case 13:
          Bt = !1;
          return;
        case 27:
        case 3:
          Bt = !0;
          return;
        default:
          kl = kl.return;
      }
  }
  function wa(l) {
    if (l !== kl) return !1;
    if (!el) return Qu(l), el = !0, !1;
    var t = l.tag, e;
    if ((e = t !== 3 && t !== 27) && ((e = t === 5) && (e = l.type, e = !(e !== "form" && e !== "button") || ss(l.type, l.memoizedProps)), e = !e), e && Al && De(l), Qu(l), t === 13) {
      if (l = l.memoizedState, l = l !== null ? l.dehydrated : null, !l) throw Error(d(317));
      Al = Bm(l);
    } else if (t === 31) {
      if (l = l.memoizedState, l = l !== null ? l.dehydrated : null, !l) throw Error(d(317));
      Al = Bm(l);
    } else
      t === 27 ? (t = Al, Je(l.type) ? (l = Ss, Ss = null, Al = l) : Al = t) : Al = kl ? Gt(l.stateNode.nextSibling) : null;
    return !0;
  }
  function ca() {
    Al = kl = null, el = !1;
  }
  function Mc() {
    var l = Ce;
    return l !== null && (gt === null ? gt = l : gt.push.apply(
      gt,
      l
    ), Ce = null), l;
  }
  function Hn(l) {
    Ce === null ? Ce = [l] : Ce.push(l);
  }
  var Uc = $t(null), fa = null, he = null;
  function Re(l, t, e) {
    xl(Uc, t._currentValue), t._currentValue = e;
  }
  function ye(l) {
    l._currentValue = Uc.current, Pl(Uc);
  }
  function Vu(l, t, e) {
    for (; l !== null; ) {
      var a = l.alternate;
      if ((l.childLanes & t) !== t ? (l.childLanes |= t, a !== null && (a.childLanes |= t)) : a !== null && (a.childLanes & t) !== t && (a.childLanes |= t), l === e) break;
      l = l.return;
    }
  }
  function Hc(l, t, e, a) {
    var n = l.child;
    for (n !== null && (n.return = l); n !== null; ) {
      var u = n.dependencies;
      if (u !== null) {
        var i = n.child;
        u = u.firstContext;
        l: for (; u !== null; ) {
          var c = u;
          u = n;
          for (var s = 0; s < t.length; s++)
            if (c.context === t[s]) {
              u.lanes |= e, c = u.alternate, c !== null && (c.lanes |= e), Vu(
                u.return,
                e,
                l
              ), a || (i = null);
              break l;
            }
          u = c.next;
        }
      } else if (n.tag === 18) {
        if (i = n.return, i === null) throw Error(d(341));
        i.lanes |= e, u = i.alternate, u !== null && (u.lanes |= e), Vu(i, e, l), i = null;
      } else
        n.tag === 13 && n.memoizedState !== null && n.memoizedState.dehydrated === null ? (n.lanes |= e, i = n.alternate, i !== null && (i.lanes |= e), Vu(
          n.return,
          e,
          l
        ), i = n.child, i = i !== null ? i.sibling : null) : i = n.child;
      if (i !== null) i.return = n;
      else
        for (i = n; i !== null; ) {
          if (i === l) {
            i = null;
            break;
          }
          if (n = i.sibling, n !== null) {
            n.return = i.return, i = n;
            break;
          }
          i = i.return;
        }
      n = i;
    }
  }
  function sa(l, t, e, a) {
    l = null;
    for (var n = t, u = !1; n !== null; ) {
      if (!u) {
        if ((n.flags & 524288) !== 0) u = !0;
        else if ((n.flags & 262144) !== 0) break;
      }
      if (n.tag === 10) {
        var i = n.alternate;
        if (i === null) throw Error(d(387));
        if (i = i.memoizedProps, i !== null) {
          var c = n.type;
          zt(n.pendingProps.value, i.value) || (l !== null ? l.push(c) : l = [c]);
        }
      } else if (n === yu.current) {
        if (i = n.alternate, i === null) throw Error(d(387));
        i.memoizedState.memoizedState !== n.memoizedState.memoizedState && (l !== null ? l.push(dn) : l = [dn]);
      }
      n = n.return;
    }
    return l !== null && Hc(
      t,
      l,
      e,
      a
    ), t.flags |= 262144, l !== null;
  }
  function Zu(l) {
    for (l = l.firstContext; l !== null; ) {
      if (!zt(
        l.context._currentValue,
        l.memoizedValue
      ))
        return !0;
      l = l.next;
    }
    return !1;
  }
  function oa(l) {
    fa = l, he = null, l = l.dependencies, l !== null && (l.firstContext = null);
  }
  function tt(l) {
    return Io(fa, l);
  }
  function Lu(l, t) {
    return fa === null && oa(l), Io(l, t);
  }
  function Io(l, t) {
    var e = t._currentValue;
    if (t = { context: t, memoizedValue: e, next: null }, he === null) {
      if (l === null) throw Error(d(308));
      he = t, l.dependencies = { lanes: 0, firstContext: t }, l.flags |= 524288;
    } else he = he.next = t;
    return e;
  }
  var qh = typeof AbortController < "u" ? AbortController : function() {
    var l = [], t = this.signal = {
      aborted: !1,
      addEventListener: function(e, a) {
        l.push(a);
      }
    };
    this.abort = function() {
      t.aborted = !0, l.forEach(function(e) {
        return e();
      });
    };
  }, Bh = o.unstable_scheduleCallback, Yh = o.unstable_NormalPriority, Gl = {
    $$typeof: al,
    Consumer: null,
    Provider: null,
    _currentValue: null,
    _currentValue2: null,
    _threadCount: 0
  };
  function qc() {
    return {
      controller: new qh(),
      data: /* @__PURE__ */ new Map(),
      refCount: 0
    };
  }
  function qn(l) {
    l.refCount--, l.refCount === 0 && Bh(Yh, function() {
      l.controller.abort();
    });
  }
  function Po(l, t) {
    if ((l.pendingLanes & 4194048) !== 0) {
      var e = l.transitionTypes;
      for (e === null && (e = l.transitionTypes = []), l = 0; l < t.length; l++) {
        var a = t[l];
        e.indexOf(a) === -1 && e.push(a);
      }
    }
  }
  var Bn = null;
  function Gh(l) {
    var t = l.transitionTypes;
    return l.transitionTypes = null, t;
  }
  var Yn = null, Bc = 0, ra = 0, Xa = null;
  function wh(l, t) {
    if (Yn === null) {
      var e = Yn = [];
      Bc = 0, ra = ls(), Xa = {
        status: "pending",
        value: void 0,
        then: function(a) {
          e.push(a);
        }
      };
    }
    return Bc++, t.then(lr, lr), t;
  }
  function lr() {
    if (--Bc === 0 && (Bn = null, Yn !== null)) {
      Xa !== null && (Xa.status = "fulfilled");
      var l = Yn;
      Yn = null, ra = 0, Xa = null;
      for (var t = 0; t < l.length; t++) (0, l[t])();
    }
  }
  function Xh(l, t) {
    var e = [], a = {
      status: "pending",
      value: null,
      reason: null,
      then: function(n) {
        e.push(n);
      }
    };
    return l.then(
      function() {
        a.status = "fulfilled", a.value = t;
        for (var n = 0; n < e.length; n++) (0, e[n])(t);
      },
      function(n) {
        for (a.status = "rejected", a.reason = n, n = 0; n < e.length; n++)
          (0, e[n])(void 0);
      }
    ), a;
  }
  var tr = G.S;
  G.S = function(l, t) {
    if (Jd = Tt(), typeof t == "object" && t !== null && typeof t.then == "function" && wh(l, t), Bn !== null)
      for (var e = un; e !== null; )
        Po(e, Bn), e = e.next;
    if (e = l.types, e !== null) {
      for (var a = un; a !== null; )
        Po(a, e), a = a.next;
      if (ra !== 0) {
        a = Bn, a === null && (a = Bn = []);
        for (var n = 0; n < e.length; n++) {
          var u = e[n];
          a.indexOf(u) === -1 && a.push(u);
        }
      }
    }
    tr !== null && tr(l, t);
  };
  var da = $t(null);
  function Yc() {
    var l = da.current;
    return l !== null ? l : zl.pooledCache;
  }
  function Ku(l, t) {
    t === null ? xl(da, da.current) : xl(da, t.pool);
  }
  function er() {
    var l = Yc();
    return l === null ? null : { parent: Gl._currentValue, pool: l };
  }
  var Qa = Error(d(460)), Gc = Error(d(474)), Ju = Error(d(542)), $u = { then: function() {
  } };
  function ar(l) {
    return l = l.status, l === "fulfilled" || l === "rejected";
  }
  function nr(l, t, e) {
    switch (e = l[e], e === void 0 ? l.push(t) : e !== t && (t.then(Ft, Ft), t = e), t.status) {
      case "fulfilled":
        return t.value;
      case "rejected":
        throw l = t.reason, ir(l), l === void 0 && !("reason" in t) ? Error(d(600)) : l;
      default:
        if (typeof t.status == "string") t.then(Ft, Ft);
        else {
          if (l = zl, l !== null && 100 < l.shellSuspendCounter)
            throw Error(d(482));
          l = t, l.status = "pending", l.then(
            function(a) {
              if (t.status === "pending") {
                var n = t;
                n.status = "fulfilled", n.value = a;
              }
            },
            function(a) {
              if (t.status === "pending") {
                var n = t;
                n.status = "rejected", n.reason = a;
              }
            }
          );
        }
        switch (t.status) {
          case "fulfilled":
            return t.value;
          case "rejected":
            throw l = t.reason, ir(l), l;
        }
        throw va = t, Qa;
    }
  }
  function ma(l) {
    try {
      var t = l._init;
      return t(l._payload);
    } catch (e) {
      throw e !== null && typeof e == "object" && typeof e.then == "function" ? (va = e, Qa) : e;
    }
  }
  var va = null;
  function ur() {
    if (va === null) throw Error(d(459));
    var l = va;
    return va = null, l;
  }
  function ir(l) {
    if (l === Qa || l === Ju)
      throw Error(d(483));
  }
  var Va = null, Gn = 0;
  function ku(l) {
    var t = Gn;
    return Gn += 1, Va === null && (Va = []), nr(Va, l, t);
  }
  function Me(l, t) {
    t = t.props.ref, l.ref = t !== void 0 ? t : null;
  }
  function Fu(l, t) {
    throw t.$$typeof === L ? Error(d(525)) : (l = Object.prototype.toString.call(t), Error(
      d(
        31,
        l === "[object Object]" ? "object with keys {" + Object.keys(t).join(", ") + "}" : l
      )
    ));
  }
  function cr(l) {
    function t(h, r) {
      if (l) {
        var S = h.deletions;
        S === null ? (h.deletions = [r], h.flags |= 16) : S.push(r);
      }
    }
    function e(h, r) {
      if (!l) return null;
      for (; r !== null; )
        t(h, r), r = r.sibling;
      return null;
    }
    function a(h) {
      for (var r = /* @__PURE__ */ new Map(); h !== null; )
        h.key === null ? r.set(h.index, h) : r.set(h.key, h), h = h.sibling;
      return r;
    }
    function n(h, r) {
      return h = me(h, r), h.index = 0, h.sibling = null, h;
    }
    function u(h, r, S) {
      return h.index = S, l ? (S = h.alternate, S !== null ? (S = S.index, S < r ? (h.flags |= 2, r) : S) : (h.flags |= 134217730, r)) : (h.flags |= 1048576, r);
    }
    function i(h) {
      return l && h.alternate === null && (h.flags |= 134217730), h;
    }
    function c(h, r, S, T) {
      return r === null || r.tag !== 6 ? (r = jc(S, h.mode, T), r.return = h, r) : (r = n(r, S), r.return = h, r);
    }
    function s(h, r, S, T) {
      var H = S.type;
      return H === Kl ? (h = p(
        h,
        r,
        S.props.children,
        T,
        S.key
      ), Me(h, S), h) : r !== null && (r.elementType === H || typeof H == "object" && H !== null && H.$$typeof === rl && ma(H) === r.type) ? (r = n(r, S.props), Me(r, S), r.return = h, r) : (r = Gu(
        S.type,
        S.key,
        S.props,
        null,
        h.mode,
        T
      ), Me(r, S), r.return = h, r);
    }
    function y(h, r, S, T) {
      return r === null || r.tag !== 4 || r.stateNode.containerInfo !== S.containerInfo || r.stateNode.implementation !== S.implementation ? (r = Cc(S, h.mode, T), r.return = h, r) : (r = n(r, S.children || []), r.return = h, r);
    }
    function p(h, r, S, T, H) {
      return r === null || r.tag !== 7 ? (r = ia(
        S,
        h.mode,
        T,
        H
      ), r.return = h, r) : (r = n(r, S), r.return = h, r);
    }
    function E(h, r, S) {
      if (typeof r == "string" && r !== "" || typeof r == "number" || typeof r == "bigint")
        return r = jc(
          "" + r,
          h.mode,
          S
        ), r.return = h, r;
      if (typeof r == "object" && r !== null) {
        switch (r.$$typeof) {
          case Cl:
            return S = Gu(
              r.type,
              r.key,
              r.props,
              null,
              h.mode,
              S
            ), Me(S, r), S.return = h, S;
          case Bl:
            return r = Cc(
              r,
              h.mode,
              S
            ), r.return = h, r;
          case rl:
            return r = ma(r), E(h, r, S);
        }
        if (hl(r) || V(r))
          return r = ia(
            r,
            h.mode,
            S,
            null
          ), r.return = h, r;
        if (typeof r.then == "function")
          return E(h, ku(r), S);
        if (r.$$typeof === al)
          return E(
            h,
            Lu(h, r),
            S
          );
        Fu(h, r);
      }
      return null;
    }
    function v(h, r, S, T) {
      var H = r !== null ? r.key : null;
      if (typeof S == "string" && S !== "" || typeof S == "number" || typeof S == "bigint")
        return H !== null ? null : c(h, r, "" + S, T);
      if (typeof S == "object" && S !== null) {
        switch (S.$$typeof) {
          case Cl:
            return S.key === H ? s(h, r, S, T) : null;
          case Bl:
            return S.key === H ? y(h, r, S, T) : null;
          case rl:
            return S = ma(S), v(h, r, S, T);
        }
        if (hl(S) || V(S))
          return H !== null ? null : p(h, r, S, T, null);
        if (typeof S.then == "function")
          return v(
            h,
            r,
            ku(S),
            T
          );
        if (S.$$typeof === al)
          return v(
            h,
            r,
            Lu(h, S),
            T
          );
        Fu(h, S);
      }
      return null;
    }
    function b(h, r, S, T, H) {
      if (typeof T == "string" && T !== "" || typeof T == "number" || typeof T == "bigint")
        return h = h.get(S) || null, c(r, h, "" + T, H);
      if (typeof T == "object" && T !== null) {
        switch (T.$$typeof) {
          case Cl:
            return h = h.get(
              T.key === null ? S : T.key
            ) || null, s(r, h, T, H);
          case Bl:
            return h = h.get(
              T.key === null ? S : T.key
            ) || null, y(r, h, T, H);
          case rl:
            return T = ma(T), b(
              h,
              r,
              S,
              T,
              H
            );
        }
        if (hl(T) || V(T))
          return h = h.get(S) || null, p(r, h, T, H, null);
        if (typeof T.then == "function")
          return b(
            h,
            r,
            S,
            ku(T),
            H
          );
        if (T.$$typeof === al)
          return b(
            h,
            r,
            S,
            Lu(r, T),
            H
          );
        Fu(r, T);
      }
      return null;
    }
    function j(h, r, S, T) {
      for (var H = null, cl = null, Z = r, $ = r = 0, Ql = null; Z !== null && $ < S.length; $++) {
        Z.index > $ ? (Ql = Z, Z = null) : Ql = Z.sibling;
        var fl = v(
          h,
          Z,
          S[$],
          T
        );
        if (fl === null) {
          Z === null && (Z = Ql);
          break;
        }
        l && Z && fl.alternate === null && t(h, Z), r = u(fl, r, $), cl === null ? H = fl : cl.sibling = fl, cl = fl, Z = Ql;
      }
      if ($ === S.length)
        return e(h, Z), el && ve(h, $), H;
      if (Z === null) {
        for (; $ < S.length; $++)
          Z = E(h, S[$], T), Z !== null && (r = u(
            Z,
            r,
            $
          ), cl === null ? H = Z : cl.sibling = Z, cl = Z);
        return el && ve(h, $), H;
      }
      for (Z = a(Z); $ < S.length; $++)
        Ql = b(
          Z,
          h,
          $,
          S[$],
          T
        ), Ql !== null && (l && (fl = Ql.alternate, fl !== null && Z.delete(fl.key === null ? $ : fl.key)), r = u(
          Ql,
          r,
          $
        ), cl === null ? H = Ql : cl.sibling = Ql, cl = Ql);
      return l && Z.forEach(function(Ie) {
        return t(h, Ie);
      }), el && ve(h, $), H;
    }
    function Y(h, r, S, T) {
      if (S == null) throw Error(d(151));
      for (var H = null, cl = null, Z = r, $ = r = 0, Ql = null, fl = S.next(); Z !== null && !fl.done; $++, fl = S.next()) {
        Z.index > $ ? (Ql = Z, Z = null) : Ql = Z.sibling;
        var Ie = v(h, Z, fl.value, T);
        if (Ie === null) {
          Z === null && (Z = Ql);
          break;
        }
        l && Z && Ie.alternate === null && t(h, Z), r = u(Ie, r, $), cl === null ? H = Ie : cl.sibling = Ie, cl = Ie, Z = Ql;
      }
      if (fl.done)
        return e(h, Z), el && ve(h, $), H;
      if (Z === null) {
        for (; !fl.done; $++, fl = S.next())
          fl = E(h, fl.value, T), fl !== null && (r = u(fl, r, $), cl === null ? H = fl : cl.sibling = fl, cl = fl);
        return el && ve(h, $), H;
      }
      for (Z = a(Z); !fl.done; $++, fl = S.next())
        fl = b(Z, h, $, fl.value, T), fl !== null && (l && (Ql = fl.alternate, Ql !== null && Z.delete(
          Ql.key === null ? $ : Ql.key
        )), r = u(fl, r, $), cl === null ? H = fl : cl.sibling = fl, cl = fl);
      return l && Z.forEach(function(Ty) {
        return t(h, Ty);
      }), el && ve(h, $), H;
    }
    function ll(h, r, S, T) {
      if (typeof S == "object" && S !== null && S.type === Kl && S.key === null && S.props.ref === void 0 && (S = S.props.children), typeof S == "object" && S !== null) {
        switch (S.$$typeof) {
          case Cl:
            l: {
              for (var H = S.key; r !== null; ) {
                if (r.key === H) {
                  if (H = S.type, H === Kl) {
                    if (r.tag === 7) {
                      e(
                        h,
                        r.sibling
                      ), T = n(
                        r,
                        S.props.children
                      ), Me(T, S), T.return = h, h = T;
                      break l;
                    }
                  } else if (r.elementType === H || typeof H == "object" && H !== null && H.$$typeof === rl && ma(H) === r.type) {
                    e(
                      h,
                      r.sibling
                    ), T = n(r, S.props), Me(T, S), T.return = h, h = T;
                    break l;
                  }
                  e(h, r);
                  break;
                } else t(h, r);
                r = r.sibling;
              }
              S.type === Kl ? (T = ia(
                S.props.children,
                h.mode,
                T,
                S.key
              ), Me(T, S), T.return = h, h = T) : (T = Gu(
                S.type,
                S.key,
                S.props,
                null,
                h.mode,
                T
              ), Me(T, S), T.return = h, h = T);
            }
            return i(h);
          case Bl:
            l: {
              for (H = S.key; r !== null; ) {
                if (r.key === H)
                  if (r.tag === 4 && r.stateNode.containerInfo === S.containerInfo && r.stateNode.implementation === S.implementation) {
                    e(
                      h,
                      r.sibling
                    ), T = n(r, S.children || []), T.return = h, h = T;
                    break l;
                  } else {
                    e(h, r);
                    break;
                  }
                else t(h, r);
                r = r.sibling;
              }
              T = Cc(S, h.mode, T), T.return = h, h = T;
            }
            return i(h);
          case rl:
            return S = ma(S), ll(
              h,
              r,
              S,
              T
            );
        }
        if (hl(S))
          return j(
            h,
            r,
            S,
            T
          );
        if (V(S)) {
          if (H = V(S), typeof H != "function") throw Error(d(150));
          return S = H.call(S), Y(
            h,
            r,
            S,
            T
          );
        }
        if (typeof S.then == "function")
          return ll(
            h,
            r,
            ku(S),
            T
          );
        if (S.$$typeof === al)
          return ll(
            h,
            r,
            Lu(h, S),
            T
          );
        Fu(h, S);
      }
      return typeof S == "string" && S !== "" || typeof S == "number" || typeof S == "bigint" ? (S = "" + S, r !== null && r.tag === 6 ? (e(h, r.sibling), T = n(r, S), T.return = h, h = T) : (e(h, r), T = jc(S, h.mode, T), T.return = h, h = T), i(h)) : e(h, r);
    }
    return function(h, r, S, T) {
      try {
        Gn = 0;
        var H = ll(
          h,
          r,
          S,
          T
        );
        return Va = null, H;
      } catch (Z) {
        if (Z === Qa || Z === Ju) throw Z;
        var cl = vt(29, Z, null, h.mode);
        return cl.lanes = T, cl.return = h, cl;
      }
    };
  }
  var ha = cr(!0), fr = cr(!1), Ue = !1;
  function wc(l) {
    l.updateQueue = {
      baseState: l.memoizedState,
      firstBaseUpdate: null,
      lastBaseUpdate: null,
      shared: { pending: null, lanes: 0, hiddenCallbacks: null },
      callbacks: null
    };
  }
  function Xc(l, t) {
    l = l.updateQueue, t.updateQueue === l && (t.updateQueue = {
      baseState: l.baseState,
      firstBaseUpdate: l.firstBaseUpdate,
      lastBaseUpdate: l.lastBaseUpdate,
      shared: l.shared,
      callbacks: null
    });
  }
  function He(l) {
    return { lane: l, tag: 0, payload: null, callback: null, next: null };
  }
  function qe(l, t, e) {
    var a = l.updateQueue;
    if (a === null) return null;
    if (a = a.shared, (yl & 2) !== 0) {
      var n = a.pending;
      return n === null ? t.next = t : (t.next = n.next, n.next = t), a.pending = t, t = Yu(l), Lo(l, null, e), t;
    }
    return Bu(l, a, t, e), Yu(l);
  }
  function wn(l, t, e) {
    if (t = t.updateQueue, t !== null && (t = t.shared, (e & 4194048) !== 0)) {
      var a = t.lanes;
      a &= l.pendingLanes, e |= a, t.lanes = e, $s(l, e);
    }
  }
  function Qc(l, t) {
    var e = l.updateQueue, a = l.alternate;
    if (a !== null && (a = a.updateQueue, e === a)) {
      var n = null, u = null;
      if (e = e.firstBaseUpdate, e !== null) {
        do {
          var i = {
            lane: e.lane,
            tag: e.tag,
            payload: e.payload,
            callback: null,
            next: null
          };
          u === null ? n = u = i : u = u.next = i, e = e.next;
        } while (e !== null);
        u === null ? n = u = t : u = u.next = t;
      } else n = u = t;
      e = {
        baseState: a.baseState,
        firstBaseUpdate: n,
        lastBaseUpdate: u,
        shared: a.shared,
        callbacks: a.callbacks
      }, l.updateQueue = e;
      return;
    }
    l = e.lastBaseUpdate, l === null ? e.firstBaseUpdate = t : l.next = t, e.lastBaseUpdate = t;
  }
  var Vc = !1;
  function Xn() {
    if (Vc) {
      var l = Xa;
      if (l !== null) throw l;
    }
  }
  function Qn(l, t, e, a) {
    Vc = !1;
    var n = l.updateQueue;
    Ue = !1;
    var u = n.firstBaseUpdate, i = n.lastBaseUpdate, c = n.shared.pending;
    if (c !== null) {
      n.shared.pending = null;
      var s = c, y = s.next;
      s.next = null, i === null ? u = y : i.next = y, i = s;
      var p = l.alternate;
      p !== null && (p = p.updateQueue, c = p.lastBaseUpdate, c !== i && (c === null ? p.firstBaseUpdate = y : c.next = y, p.lastBaseUpdate = s));
    }
    if (u !== null) {
      var E = n.baseState;
      i = 0, p = y = s = null, c = u;
      do {
        var v = c.lane & -536870913, b = v !== c.lane;
        if (b ? (il & v) === v : (a & v) === v) {
          v !== 0 && v === ra && (Vc = !0), p !== null && (p = p.next = {
            lane: 0,
            tag: c.tag,
            payload: c.payload,
            callback: null,
            next: null
          });
          l: {
            var j = l, Y = c;
            v = t;
            var ll = e;
            switch (Y.tag) {
              case 1:
                if (j = Y.payload, typeof j == "function") {
                  E = j.call(ll, E, v);
                  break l;
                }
                E = j;
                break l;
              case 3:
                j.flags = j.flags & -65537 | 128;
              case 0:
                if (j = Y.payload, v = typeof j == "function" ? j.call(ll, E, v) : j, v == null) break l;
                E = I({}, E, v);
                break l;
              case 2:
                Ue = !0;
            }
          }
          v = c.callback, v !== null && (l.flags |= 64, b && (l.flags |= 8192), b = n.callbacks, b === null ? n.callbacks = [v] : b.push(v));
        } else
          b = {
            lane: v,
            tag: c.tag,
            payload: c.payload,
            callback: c.callback,
            next: null
          }, p === null ? (y = p = b, s = E) : p = p.next = b, i |= v;
        if (c = c.next, c === null) {
          if (c = n.shared.pending, c === null)
            break;
          b = c, c = b.next, b.next = null, n.lastBaseUpdate = b, n.shared.pending = null;
        }
      } while (!0);
      p === null && (s = E), n.baseState = s, n.firstBaseUpdate = y, n.lastBaseUpdate = p, u === null && (n.shared.lanes = 0), Ve |= i, l.lanes = i, l.memoizedState = E;
    }
  }
  function sr(l, t) {
    if (typeof l != "function")
      throw Error(d(191, l));
    l.call(t);
  }
  function or(l, t) {
    var e = l.callbacks;
    if (e !== null)
      for (l.callbacks = null, l = 0; l < e.length; l++)
        sr(e[l], t);
  }
  var Be = $t(null), Wu = $t(0);
  function rr(l, t) {
    l = Te, xl(Wu, l), xl(Be, t), Te = l | t.baseLanes;
  }
  function Zc() {
    xl(Wu, Te), xl(Be, Be.current);
  }
  function Lc() {
    Te = Wu.current, Pl(Be), Pl(Wu);
  }
  var et = $t(null), ft = null;
  function Ye(l) {
    var t = l.alternate;
    xl(at, at.current & 1), xl(et, l), ft === null && (t === null || Be.current !== null || t.memoizedState !== null) && (ft = l);
  }
  function Kc(l) {
    xl(at, at.current), xl(et, l), ft === null && (ft = l);
  }
  function dr(l) {
    l.tag === 22 ? (xl(at, at.current), xl(et, l), ft === null && (ft = l)) : Ge();
  }
  function Ge() {
    xl(at, at.current), xl(et, et.current);
  }
  function Ot(l) {
    Pl(et), ft === l && (ft = null), Pl(at);
  }
  var at = $t(0);
  function Vn(l, t) {
    xl(et, et.current), xl(at, t);
  }
  function Jc(l) {
    Pl(at), Pl(et), ft === l && (ft = null);
  }
  function Iu(l) {
    for (var t = l; t !== null; ) {
      if (t.tag === 13) {
        var e = t.memoizedState;
        if (e !== null && (e = e.dehydrated, e === null || ys(e) || gs(e)))
          return t;
      } else if (t.tag === 19 && t.memoizedProps.revealOrder !== "independent") {
        if ((t.flags & 128) !== 0) return t;
      } else if (t.child !== null) {
        t.child.return = t, t = t.child;
        continue;
      }
      if (t === l) break;
      for (; t.sibling === null; ) {
        if (t.return === null || t.return === l) return null;
        t = t.return;
      }
      t.sibling.return = t.return, t = t.sibling;
    }
    return null;
  }
  var ge = 0, P = null, _l = null, wl = null, Pu = !1, Za = !1, ya = !1, li = 0, Zn = 0, La = null, Qh = 0;
  function Hl() {
    throw Error(d(321));
  }
  function $c(l, t) {
    if (t === null) return !1;
    for (var e = 0; e < t.length && e < l.length; e++)
      if (!zt(l[e], t[e])) return !1;
    return !0;
  }
  function kc(l, t, e, a, n, u) {
    return ge = u, P = t, t.memoizedState = null, t.updateQueue = null, t.lanes = 0, G.H = l === null || l.memoizedState === null ? kr : Fr, ya = !1, u = e(a, n), ya = !1, Za && (u = vr(
      t,
      e,
      a,
      n
    )), mr(l), u;
  }
  function mr(l) {
    G.H = ci;
    var t = _l !== null && _l.next !== null;
    if (ge = 0, wl = _l = P = null, Pu = !1, Zn = 0, La = null, t) throw Error(d(300));
    l === null || Xl || (l = l.dependencies, l !== null && Zu(l) && (Xl = !0));
  }
  function vr(l, t, e, a) {
    P = l;
    var n = 0;
    do {
      if (Za && (La = null), Zn = 0, Za = !1, 25 <= n) throw Error(d(301));
      if (n += 1, wl = _l = null, l.updateQueue != null) {
        var u = l.updateQueue;
        u.lastEffect = null, u.events = null, u.stores = null, u.memoCache != null && (u.memoCache.index = 0);
      }
      G.H = Fh, u = t(e, a);
    } while (Za);
    return u;
  }
  function Vh() {
    var l = G.H, t = l.useState()[0];
    return t = typeof t.then == "function" ? Ln(t) : t, l = l.useState()[0], (_l !== null ? _l.memoizedState : null) !== l && (P.flags |= 1024), t;
  }
  function Fc() {
    var l = li !== 0;
    return li = 0, l;
  }
  function Wc(l, t, e) {
    t.updateQueue = l.updateQueue, t.flags &= -2053, l.lanes &= ~e;
  }
  function Ic(l) {
    if (Pu) {
      for (l = l.memoizedState; l !== null; ) {
        var t = l.queue;
        t !== null && (t.pending = null), l = l.next;
      }
      Pu = !1;
    }
    ge = 0, wl = _l = P = null, Za = !1, Zn = li = 0, La = null;
  }
  function ot() {
    var l = {
      memoizedState: null,
      baseState: null,
      baseQueue: null,
      queue: null,
      next: null
    };
    return wl === null ? P.memoizedState = wl = l : wl = wl.next = l, wl;
  }
  function Yl() {
    if (_l === null) {
      var l = P.alternate;
      l = l !== null ? l.memoizedState : null;
    } else l = _l.next;
    var t = wl === null ? P.memoizedState : wl.next;
    if (t !== null)
      wl = t, _l = l;
    else {
      if (l === null)
        throw P.alternate === null ? Error(d(467)) : Error(d(310));
      _l = l, l = {
        memoizedState: _l.memoizedState,
        baseState: _l.baseState,
        baseQueue: _l.baseQueue,
        queue: _l.queue,
        next: null
      }, wl === null ? P.memoizedState = wl = l : wl = wl.next = l;
    }
    return wl;
  }
  function ti() {
    return { lastEffect: null, events: null, stores: null, memoCache: null };
  }
  function Ln(l) {
    var t = Zn;
    return Zn += 1, La === null && (La = []), l = nr(La, l, t), t = P, (wl === null ? t.memoizedState : wl.next) === null && (t = t.alternate, G.H = t === null || t.memoizedState === null ? kr : Fr), l;
  }
  function ei(l) {
    if (l !== null && typeof l == "object") {
      if (typeof l.then == "function") return Ln(l);
      if (l.$$typeof === _) return;
      if (l.$$typeof === al) return tt(l);
    }
    throw Error(d(438, String(l)));
  }
  function Pc(l) {
    var t = null, e = P.updateQueue;
    if (e !== null && (t = e.memoCache), t == null) {
      var a = P.alternate;
      a !== null && (a = a.updateQueue, a !== null && (a = a.memoCache, a != null && (t = {
        data: a.data.map(function(n) {
          return n.slice();
        }),
        index: 0
      })));
    }
    if (t == null && (t = { data: [], index: 0 }), e === null && (e = ti(), P.updateQueue = e), e.memoCache = t, e = t.data[t.index], e === void 0)
      for (e = t.data[t.index] = Array(l), a = 0; a < l; a++)
        e[a] = bl;
    return t.index++, e;
  }
  function Se(l, t) {
    return typeof t == "function" ? t(l) : t;
  }
  function ai(l) {
    var t = Yl();
    return lf(t, _l, l);
  }
  function lf(l, t, e) {
    var a = l.queue;
    if (a === null) throw Error(d(311));
    a.lastRenderedReducer = e;
    var n = l.baseQueue, u = a.pending;
    if (u !== null) {
      if (n !== null) {
        var i = n.next;
        n.next = u.next, u.next = i;
      }
      t.baseQueue = n = u, a.pending = null;
    }
    if (u = l.baseState, n === null) l.memoizedState = u;
    else {
      t = n.next;
      var c = i = null, s = null, y = t, p = !1;
      do {
        var E = y.lane & -536870913;
        if (E !== y.lane ? (il & E) === E : (ge & E) === E) {
          var v = y.revertLane;
          if (v === 0)
            s !== null && (s = s.next = {
              lane: 0,
              revertLane: 0,
              gesture: null,
              action: y.action,
              hasEagerState: y.hasEagerState,
              eagerState: y.eagerState,
              next: null
            }), E === ra && (p = !0);
          else if ((ge & v) === v) {
            y = y.next, v === ra && (p = !0);
            continue;
          } else
            E = {
              lane: 0,
              revertLane: y.revertLane,
              gesture: null,
              action: y.action,
              hasEagerState: y.hasEagerState,
              eagerState: y.eagerState,
              next: null
            }, s === null ? (c = s = E, i = u) : s = s.next = E, P.lanes |= v, Ve |= v;
          E = y.action, ya && e(u, E), u = y.hasEagerState ? y.eagerState : e(u, E);
        } else
          v = {
            lane: E,
            revertLane: y.revertLane,
            gesture: y.gesture,
            action: y.action,
            hasEagerState: y.hasEagerState,
            eagerState: y.eagerState,
            next: null
          }, s === null ? (c = s = v, i = u) : s = s.next = v, P.lanes |= E, Ve |= E;
        y = y.next;
      } while (y !== null && y !== t);
      if (s === null ? i = u : s.next = c, !zt(u, l.memoizedState) && (Xl = !0, p && (e = Xa, e !== null)))
        throw e;
      l.memoizedState = u, l.baseState = i, l.baseQueue = s, a.lastRenderedState = u;
    }
    return n === null && (a.lanes = 0), [l.memoizedState, a.dispatch];
  }
  function tf(l) {
    var t = Yl(), e = t.queue;
    if (e === null) throw Error(d(311));
    e.lastRenderedReducer = l;
    var a = e.dispatch, n = e.pending, u = t.memoizedState;
    if (n !== null) {
      e.pending = null;
      var i = n = n.next;
      do
        u = l(u, i.action), i = i.next;
      while (i !== n);
      zt(u, t.memoizedState) || (Xl = !0), t.memoizedState = u, t.baseQueue === null && (t.baseState = u), e.lastRenderedState = u;
    }
    return [u, a];
  }
  function hr(l, t, e) {
    var a = P, n = Yl(), u = el;
    if (u) {
      if (e === void 0) throw Error(d(407));
      e = e();
    } else e = t();
    var i = !zt(
      (_l || n).memoizedState,
      e
    );
    if (i && (n.memoizedState = e, Xl = !0), n = n.queue, nf(Sr.bind(null, a, n, l), [
      l
    ]), l = n.getSnapshot !== t || i || wl !== null && (wl.memoizedState.tag & 1) !== 0, Ka(
      l ? 9 : 8,
      { destroy: void 0 },
      gr.bind(null, a, n, e, t),
      null
    ), l) {
      if (a.flags |= 2048, zl === null) throw Error(d(349));
      u || (ge & 127) !== 0 || yr(a, t, e);
    }
    return e;
  }
  function yr(l, t, e) {
    l.flags |= 16384, l = { getSnapshot: t, value: e }, t = P.updateQueue, t === null ? (t = ti(), P.updateQueue = t, t.stores = [l]) : (e = t.stores, e === null ? t.stores = [l] : e.push(l));
  }
  function gr(l, t, e, a) {
    t.value = e, t.getSnapshot = a, br(t) && pr(l);
  }
  function Sr(l, t, e) {
    return e(function() {
      br(t) && pr(l);
    });
  }
  function br(l) {
    var t = l.getSnapshot;
    l = l.value;
    try {
      var e = t();
      return !zt(l, e);
    } catch {
      return !0;
    }
  }
  function pr(l) {
    var t = ua(l, 2);
    t !== null && St(t, l, 2);
  }
  function ef(l) {
    var t = ot();
    if (typeof l == "function") {
      var e = l;
      if (l = e(), ya) {
        Oe(!0);
        try {
          e();
        } finally {
          Oe(!1);
        }
      }
    }
    return t.memoizedState = t.baseState = l, t.queue = {
      pending: null,
      lanes: 0,
      dispatch: null,
      lastRenderedReducer: Se,
      lastRenderedState: l
    }, t;
  }
  function Tr(l, t, e, a) {
    return l.baseState = e, lf(
      l,
      _l,
      typeof a == "function" ? a : Se
    );
  }
  function Zh(l, t, e, a, n) {
    if (ii(l)) throw Error(d(485));
    if (l = t.action, l !== null) {
      var u = {
        payload: n,
        action: l,
        next: null,
        isTransition: !0,
        status: "pending",
        value: null,
        reason: null,
        listeners: [],
        then: function(i) {
          u.listeners.push(i);
        }
      };
      G.T !== null ? e(!0) : u.isTransition = !1, a(u), e = t.pending, e === null ? (u.next = t.pending = u, Er(t, u)) : (u.next = e.next, t.pending = e.next = u);
    }
  }
  function Er(l, t) {
    var e = t.action, a = t.payload, n = l.state;
    if (t.isTransition) {
      var u = G.T, i = {};
      i.types = u !== null ? u.types : null, G.T = i;
      try {
        var c = e(n, a), s = G.S;
        s !== null && s(i, c), Nr(l, t, c);
      } catch (y) {
        af(l, t, y);
      } finally {
        u !== null && i.types !== null && (u.types = i.types), G.T = u;
      }
    } else
      try {
        u = e(n, a), Nr(l, t, u);
      } catch (y) {
        af(l, t, y);
      }
  }
  function Nr(l, t, e) {
    e !== null && typeof e == "object" && typeof e.then == "function" ? e.then(
      function(a) {
        _r(l, t, a);
      },
      function(a) {
        return af(l, t, a);
      }
    ) : _r(l, t, e);
  }
  function _r(l, t, e) {
    t.status = "fulfilled", t.value = e, zr(t), l.state = e, t = l.pending, t !== null && (e = t.next, e === t ? l.pending = null : (e = e.next, t.next = e, Er(l, e)));
  }
  function af(l, t, e) {
    var a = l.pending;
    if (l.pending = null, a !== null) {
      a = a.next;
      do
        t.status = "rejected", t.reason = e, zr(t), t = t.next;
      while (t !== a);
    }
    l.action = null;
  }
  function zr(l) {
    l = l.listeners;
    for (var t = 0; t < l.length; t++) (0, l[t])();
  }
  function Or(l, t) {
    return t;
  }
  function xr(l, t) {
    if (el) {
      var e = zl.formState;
      if (e !== null) {
        l: {
          var a = P;
          if (el) {
            if (Al) {
              t: {
                for (var n = Al, u = Bt; n.nodeType !== 8; ) {
                  if (!u) {
                    n = null;
                    break t;
                  }
                  if (n = Gt(
                    n.nextSibling
                  ), n === null) {
                    n = null;
                    break t;
                  }
                }
                u = n.data, n = u === "F!" || u === "F" ? n : null;
              }
              if (n) {
                Al = Gt(
                  n.nextSibling
                ), a = n.data === "F!";
                break l;
              }
            }
            De(a);
          }
          a = !1;
        }
        a && (t = e[0]);
      }
    }
    return e = ot(), e.memoizedState = e.baseState = t, a = {
      pending: null,
      lanes: 0,
      dispatch: null,
      lastRenderedReducer: Or,
      lastRenderedState: t
    }, e.queue = a, e = Kr.bind(
      null,
      P,
      a
    ), a.dispatch = e, a = ef(!1), u = of.bind(
      null,
      P,
      !1,
      a.queue
    ), a = ot(), n = {
      state: t,
      dispatch: null,
      action: l,
      pending: null
    }, a.queue = n, e = Zh.bind(
      null,
      P,
      n,
      u,
      e
    ), n.dispatch = e, a.memoizedState = l, [t, e, !1];
  }
  function Ar(l) {
    var t = Yl();
    return jr(t, _l, l);
  }
  function jr(l, t, e) {
    if (t = lf(
      l,
      t,
      Or
    )[0], l = ai(Se)[0], typeof t == "object" && t !== null && typeof t.then == "function")
      try {
        var a = Ln(t);
      } catch (i) {
        throw i === Qa ? Ju : i;
      }
    else a = t;
    t = Yl();
    var n = t.queue, u = n.dispatch;
    return e !== t.memoizedState && (P.flags |= 2048, Ka(
      9,
      { destroy: void 0 },
      Lh.bind(null, n, e),
      null
    )), [a, u, l];
  }
  function Lh(l, t) {
    l.action = t;
  }
  function Cr(l) {
    var t = Yl(), e = _l;
    if (e !== null)
      return jr(t, e, l);
    Yl(), t = t.memoizedState, e = Yl();
    var a = e.queue.dispatch;
    return e.memoizedState = l, [t, a, !1];
  }
  function Ka(l, t, e, a) {
    return l = { tag: l, create: e, deps: a, inst: t, next: null }, t = P.updateQueue, t === null && (t = ti(), P.updateQueue = t), e = t.lastEffect, e === null ? t.lastEffect = l.next = l : (a = e.next, e.next = l, l.next = a, t.lastEffect = l), l;
  }
  function Dr() {
    return Yl().memoizedState;
  }
  function ni(l, t, e, a) {
    var n = ot();
    P.flags |= l, n.memoizedState = Ka(
      1 | t,
      { destroy: void 0 },
      e,
      a === void 0 ? null : a
    );
  }
  function ui(l, t, e, a) {
    var n = Yl();
    a = a === void 0 ? null : a;
    var u = n.memoizedState.inst;
    _l !== null && a !== null && $c(a, _l.memoizedState.deps) ? n.memoizedState = Ka(t, u, e, a) : (P.flags |= l, n.memoizedState = Ka(
      1 | t,
      u,
      e,
      a
    ));
  }
  function Rr(l, t) {
    ni(8390656, 8, l, t);
  }
  function nf(l, t) {
    ui(2048, 8, l, t);
  }
  function Kh(l) {
    P.flags |= 4;
    var t = P.updateQueue;
    if (t === null)
      t = ti(), P.updateQueue = t, t.events = [l];
    else {
      var e = t.events;
      e === null ? t.events = [l] : e.push(l);
    }
  }
  function Mr(l) {
    var t = Yl().memoizedState;
    return Kh({ ref: t, nextImpl: l }), function() {
      if ((yl & 2) !== 0) throw Error(d(440));
      return t.impl.apply(void 0, arguments);
    };
  }
  function Ur(l, t) {
    return ui(4, 2, l, t);
  }
  function Hr(l, t) {
    return ui(4, 4, l, t);
  }
  function qr(l, t) {
    if (typeof t == "function") {
      l = l();
      var e = t(l);
      return function() {
        typeof e == "function" ? e() : t(null);
      };
    }
    if (t != null)
      return l = l(), t.current = l, function() {
        t.current = null;
      };
  }
  function Br(l, t, e) {
    e = e != null ? e.concat([l]) : null, ui(4, 4, qr.bind(null, t, l), e);
  }
  function uf() {
  }
  function Yr(l, t) {
    var e = Yl();
    t = t === void 0 ? null : t;
    var a = e.memoizedState;
    return t !== null && $c(t, a[1]) ? a[0] : (e.memoizedState = [l, t], l);
  }
  function Gr(l, t) {
    var e = Yl();
    t = t === void 0 ? null : t;
    var a = e.memoizedState;
    if (t !== null && $c(t, a[1]))
      return a[0];
    if (a = l(), ya) {
      Oe(!0);
      try {
        l();
      } finally {
        Oe(!1);
      }
    }
    return e.memoizedState = [a, t], a;
  }
  function cf(l, t, e) {
    return e === void 0 || (ge & 1073741824) !== 0 && (il & 261930) === 0 ? l.memoizedState = t : (l.memoizedState = e, l = kd(), P.lanes |= l, Ve |= l, e);
  }
  function wr(l, t, e, a) {
    return zt(e, t) ? e : Be.current !== null ? (l = cf(l, e, a), zt(l, t) || (Xl = !0), l) : (ge & 106) === 0 || (ge & 1073741824) !== 0 && (il & 261930) === 0 ? (Xl = !0, l.memoizedState = e) : (l = kd(), P.lanes |= l, Ve |= l, t);
  }
  function Xr(l, t, e, a, n) {
    var u = F.p;
    F.p = u !== 0 && 8 > u ? u : 8;
    var i = G.T, c = {};
    c.types = i !== null ? i.types : null, G.T = c, of(l, !1, t, e);
    try {
      var s = n(), y = G.S;
      if (y !== null && y(c, s), s !== null && typeof s == "object" && typeof s.then == "function") {
        var p = Xh(
          s,
          a
        );
        Kn(
          l,
          t,
          p,
          Ct(l)
        );
      } else
        Kn(
          l,
          t,
          a,
          Ct(l)
        );
    } catch (E) {
      Kn(
        l,
        t,
        { then: function() {
        }, status: "rejected", reason: E },
        Ct()
      );
    } finally {
      F.p = u, i !== null && c.types !== null && (i.types = c.types), G.T = i;
    }
  }
  function Jh() {
  }
  function ff(l, t, e, a) {
    if (l.tag !== 5) throw Error(d(476));
    var n = Qr(l).queue;
    Xr(
      l,
      n,
      t,
      ce,
      e === null ? Jh : function() {
        return Vr(l), e(a);
      }
    );
  }
  function Qr(l) {
    var t = l.memoizedState;
    if (t !== null) return t;
    t = {
      memoizedState: ce,
      baseState: ce,
      baseQueue: null,
      queue: {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: Se,
        lastRenderedState: ce
      },
      next: null
    };
    var e = {};
    return t.next = {
      memoizedState: e,
      baseState: e,
      baseQueue: null,
      queue: {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: Se,
        lastRenderedState: e
      },
      next: null
    }, l.memoizedState = t, l = l.alternate, l !== null && (l.memoizedState = t), t;
  }
  function Vr(l) {
    var t = Qr(l);
    t.next === null && (t = l.alternate.memoizedState), Kn(
      l,
      t.next.queue,
      {},
      Ct()
    );
  }
  function sf() {
    return tt(dn);
  }
  function Zr() {
    return Yl().memoizedState;
  }
  function Lr() {
    return Yl().memoizedState;
  }
  function $h(l) {
    for (var t = l.return; t !== null; ) {
      switch (t.tag) {
        case 24:
        case 3:
          var e = Ct();
          l = He(e);
          var a = qe(t, l, e);
          a !== null && (St(a, t, e), wn(a, t, e)), t = { cache: qc() }, l.payload = t;
          return;
      }
      t = t.return;
    }
  }
  function kh(l, t, e) {
    var a = Ct();
    e = {
      lane: a,
      revertLane: 0,
      gesture: null,
      action: e,
      hasEagerState: !1,
      eagerState: null,
      next: null
    }, ii(l) ? Jr(t, e) : (e = xc(l, t, e, a), e !== null && (St(e, l, a), $r(e, t, a)));
  }
  function Kr(l, t, e) {
    var a = Ct();
    Kn(l, t, e, a);
  }
  function Kn(l, t, e, a) {
    var n = {
      lane: a,
      revertLane: 0,
      gesture: null,
      action: e,
      hasEagerState: !1,
      eagerState: null,
      next: null
    };
    if (ii(l)) Jr(t, n);
    else {
      var u = l.alternate;
      if (l.lanes === 0 && (u === null || u.lanes === 0) && (u = t.lastRenderedReducer, u !== null))
        try {
          var i = t.lastRenderedState, c = u(i, e);
          if (n.hasEagerState = !0, n.eagerState = c, zt(c, i))
            return Bu(l, t, n, 0), zl === null && qu(), !1;
        } catch {
        }
      if (e = xc(l, t, n, a), e !== null)
        return St(e, l, a), $r(e, t, a), !0;
    }
    return !1;
  }
  function of(l, t, e, a) {
    if (a = {
      lane: 2,
      revertLane: ls(),
      gesture: null,
      action: a,
      hasEagerState: !1,
      eagerState: null,
      next: null
    }, ii(l)) {
      if (t) throw Error(d(479));
    } else
      t = xc(
        l,
        e,
        a,
        2
      ), t !== null && St(t, l, 2);
  }
  function ii(l) {
    var t = l.alternate;
    return l === P || t !== null && t === P;
  }
  function Jr(l, t) {
    Za = Pu = !0;
    var e = l.pending;
    e === null ? t.next = t : (t.next = e.next, e.next = t), l.pending = t;
  }
  function $r(l, t, e) {
    if ((e & 4194048) !== 0) {
      var a = t.lanes;
      a &= l.pendingLanes, e |= a, t.lanes = e, $s(l, e);
    }
  }
  var ci = {
    readContext: tt,
    use: ei,
    useCallback: Hl,
    useContext: Hl,
    useEffect: Hl,
    useImperativeHandle: Hl,
    useLayoutEffect: Hl,
    useInsertionEffect: Hl,
    useMemo: Hl,
    useReducer: Hl,
    useRef: Hl,
    useState: Hl,
    useDebugValue: Hl,
    useDeferredValue: Hl,
    useTransition: Hl,
    useSyncExternalStore: Hl,
    useId: Hl,
    useHostTransitionStatus: Hl,
    useFormState: Hl,
    useActionState: Hl,
    useOptimistic: Hl,
    useMemoCache: Hl,
    useCacheRefresh: Hl,
    useEffectEvent: Hl
  }, kr = {
    readContext: tt,
    use: ei,
    useCallback: function(l, t) {
      return ot().memoizedState = [
        l,
        t === void 0 ? null : t
      ], l;
    },
    useContext: tt,
    useEffect: Rr,
    useImperativeHandle: function(l, t, e) {
      e = e != null ? e.concat([l]) : null, ni(
        4194308,
        4,
        qr.bind(null, t, l),
        e
      );
    },
    useLayoutEffect: function(l, t) {
      return ni(4194308, 4, l, t);
    },
    useInsertionEffect: function(l, t) {
      ni(4, 2, l, t);
    },
    useMemo: function(l, t) {
      var e = ot();
      t = t === void 0 ? null : t;
      var a = l();
      if (ya) {
        Oe(!0);
        try {
          l();
        } finally {
          Oe(!1);
        }
      }
      return e.memoizedState = [a, t], a;
    },
    useReducer: function(l, t, e) {
      var a = ot();
      if (e !== void 0) {
        var n = e(t);
        if (ya) {
          Oe(!0);
          try {
            e(t);
          } finally {
            Oe(!1);
          }
        }
      } else n = t;
      return a.memoizedState = a.baseState = n, l = {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: l,
        lastRenderedState: n
      }, a.queue = l, l = l.dispatch = kh.bind(
        null,
        P,
        l
      ), [a.memoizedState, l];
    },
    useRef: function(l) {
      var t = ot();
      return l = { current: l }, t.memoizedState = l;
    },
    useState: function(l) {
      l = ef(l);
      var t = l.queue, e = Kr.bind(null, P, t);
      return t.dispatch = e, [l.memoizedState, e];
    },
    useDebugValue: uf,
    useDeferredValue: function(l, t) {
      var e = ot();
      return cf(e, l, t);
    },
    useTransition: function() {
      var l = ef(!1);
      return l = Xr.bind(
        null,
        P,
        l.queue,
        !0,
        !1
      ), ot().memoizedState = l, [!1, l];
    },
    useSyncExternalStore: function(l, t, e) {
      var a = P, n = ot();
      if (el) {
        if (e === void 0)
          throw Error(d(407));
        e = e();
      } else {
        if (e = t(), zl === null)
          throw Error(d(349));
        (il & 127) !== 0 || yr(a, t, e);
      }
      n.memoizedState = e;
      var u = { value: e, getSnapshot: t };
      return n.queue = u, Rr(Sr.bind(null, a, u, l), [
        l
      ]), a.flags |= 2048, Ka(
        9,
        { destroy: void 0 },
        gr.bind(
          null,
          a,
          u,
          e,
          t
        ),
        null
      ), e;
    },
    useId: function() {
      var l = ot(), t = zl.identifierPrefix;
      if (el) {
        var e = It, a = Wt;
        e = (a & ~(1 << 32 - Nt(a) - 1)).toString(32) + e, t = "_" + t + "R_" + e, e = li++, 0 < e && (t += "H" + e.toString(32)), t += "_";
      } else
        e = Qh++, t = "_" + t + "r_" + e.toString(32) + "_";
      return l.memoizedState = t;
    },
    useHostTransitionStatus: sf,
    useFormState: xr,
    useActionState: xr,
    useOptimistic: function(l) {
      var t = ot();
      t.memoizedState = t.baseState = l;
      var e = {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: null,
        lastRenderedState: null
      };
      return t.queue = e, t = of.bind(
        null,
        P,
        !0,
        e
      ), e.dispatch = t, [l, t];
    },
    useMemoCache: Pc,
    useCacheRefresh: function() {
      return ot().memoizedState = $h.bind(
        null,
        P
      );
    },
    useEffectEvent: function(l) {
      var t = ot(), e = { impl: l };
      return t.memoizedState = e, function() {
        if ((yl & 2) !== 0)
          throw Error(d(440));
        return e.impl.apply(void 0, arguments);
      };
    }
  }, Fr = {
    readContext: tt,
    use: ei,
    useCallback: Yr,
    useContext: tt,
    useEffect: nf,
    useImperativeHandle: Br,
    useInsertionEffect: Ur,
    useLayoutEffect: Hr,
    useMemo: Gr,
    useReducer: ai,
    useRef: Dr,
    useState: function() {
      return ai(Se);
    },
    useDebugValue: uf,
    useDeferredValue: function(l, t) {
      var e = Yl();
      return wr(
        e,
        _l.memoizedState,
        l,
        t
      );
    },
    useTransition: function() {
      var l = ai(Se)[0], t = Yl().memoizedState;
      return [
        typeof l == "boolean" ? l : Ln(l),
        t
      ];
    },
    useSyncExternalStore: hr,
    useId: Zr,
    useHostTransitionStatus: sf,
    useFormState: Ar,
    useActionState: Ar,
    useOptimistic: function(l, t) {
      var e = Yl();
      return Tr(e, _l, l, t);
    },
    useMemoCache: Pc,
    useCacheRefresh: Lr,
    useEffectEvent: Mr
  }, Fh = {
    readContext: tt,
    use: ei,
    useCallback: Yr,
    useContext: tt,
    useEffect: nf,
    useImperativeHandle: Br,
    useInsertionEffect: Ur,
    useLayoutEffect: Hr,
    useMemo: Gr,
    useReducer: tf,
    useRef: Dr,
    useState: function() {
      return tf(Se);
    },
    useDebugValue: uf,
    useDeferredValue: function(l, t) {
      var e = Yl();
      return _l === null ? cf(e, l, t) : wr(
        e,
        _l.memoizedState,
        l,
        t
      );
    },
    useTransition: function() {
      var l = tf(Se)[0], t = Yl().memoizedState;
      return [
        typeof l == "boolean" ? l : Ln(l),
        t
      ];
    },
    useSyncExternalStore: hr,
    useId: Zr,
    useHostTransitionStatus: sf,
    useFormState: Cr,
    useActionState: Cr,
    useOptimistic: function(l, t) {
      var e = Yl();
      return _l !== null ? Tr(e, _l, l, t) : (e.baseState = l, [l, e.queue.dispatch]);
    },
    useMemoCache: Pc,
    useCacheRefresh: Lr,
    useEffectEvent: Mr
  };
  function rf(l, t, e, a) {
    t = l.memoizedState, e = e(a, t), e = e == null ? t : I({}, t, e), l.memoizedState = e, l.lanes === 0 && (l.updateQueue.baseState = e);
  }
  var df = {
    enqueueSetState: function(l, t, e) {
      l = l._reactInternals;
      var a = Ct(), n = He(a);
      n.payload = t, e != null && (n.callback = e), t = qe(l, n, a), t !== null && (St(t, l, a), wn(t, l, a));
    },
    enqueueReplaceState: function(l, t, e) {
      l = l._reactInternals;
      var a = Ct(), n = He(a);
      n.tag = 1, n.payload = t, e != null && (n.callback = e), t = qe(l, n, a), t !== null && (St(t, l, a), wn(t, l, a));
    },
    enqueueForceUpdate: function(l, t) {
      l = l._reactInternals;
      var e = Ct(), a = He(e);
      a.tag = 2, t != null && (a.callback = t), t = qe(l, a, e), t !== null && (St(t, l, e), wn(t, l, e));
    }
  };
  function Wr(l, t, e, a, n, u, i) {
    return l = l.stateNode, typeof l.shouldComponentUpdate == "function" ? l.shouldComponentUpdate(a, u, i) : t.prototype && t.prototype.isPureReactComponent ? !Rn(e, a) || !Rn(n, u) : !0;
  }
  function Ir(l, t, e, a) {
    l = t.state, typeof t.componentWillReceiveProps == "function" && t.componentWillReceiveProps(e, a), typeof t.UNSAFE_componentWillReceiveProps == "function" && t.UNSAFE_componentWillReceiveProps(e, a), t.state !== l && df.enqueueReplaceState(t, t.state, null);
  }
  function ga(l, t) {
    var e = t;
    if ("ref" in t) {
      e = {};
      for (var a in t)
        a !== "ref" && (e[a] = t[a]);
    }
    if (l = l.defaultProps) {
      e === t && (e = I({}, e));
      for (var n in l)
        e[n] === void 0 && (e[n] = l[n]);
    }
    return e;
  }
  function Pr(l) {
    Hu(l);
  }
  function ld(l) {
    console.error(l);
  }
  function td(l) {
    Hu(l);
  }
  function fi(l, t) {
    try {
      var e = l.onUncaughtError;
      e(t.value, { componentStack: t.stack });
    } catch (a) {
      setTimeout(function() {
        throw a;
      });
    }
  }
  function ed(l, t, e) {
    try {
      var a = l.onCaughtError;
      a(e.value, {
        componentStack: e.stack,
        errorBoundary: t.tag === 1 ? t.stateNode : null
      });
    } catch (n) {
      setTimeout(function() {
        throw n;
      });
    }
  }
  function mf(l, t, e) {
    return e = He(e), e.tag = 3, e.payload = { element: null }, e.callback = function() {
      fi(l, t);
    }, e;
  }
  function ad(l) {
    return l = He(l), l.tag = 3, l;
  }
  function nd(l, t, e, a) {
    var n = e.type.getDerivedStateFromError;
    if (typeof n == "function") {
      var u = a.value;
      l.payload = function() {
        return n(u);
      }, l.callback = function() {
        ed(t, e, a);
      };
    }
    var i = e.stateNode;
    i !== null && typeof i.componentDidCatch == "function" && (l.callback = function() {
      ed(t, e, a), typeof n != "function" && (Ze === null ? Ze = /* @__PURE__ */ new Set([this]) : Ze.add(this));
      var c = a.stack;
      this.componentDidCatch(a.value, {
        componentStack: c !== null ? c : ""
      });
    });
  }
  function Wh(l, t, e, a, n) {
    if (e.flags |= 32768, a !== null && typeof a == "object" && typeof a.then == "function") {
      if (t = e.alternate, t !== null && sa(
        t,
        e,
        n,
        !0
      ), e = et.current, e !== null) {
        switch (e.tag) {
          case 31:
          case 13:
          case 19:
            return ft === null ? ji() : e.alternate === null && ql === 0 && (ql = 3), e.flags &= -257, e.flags |= 65536, e.lanes = n, a === $u ? e.flags |= 16384 : (t = e.updateQueue, t === null ? e.updateQueue = /* @__PURE__ */ new Set([a]) : t.add(a), Wf(l, a, n)), !1;
          case 22:
            return e.flags |= 65536, a === $u ? e.flags |= 16384 : (t = e.updateQueue, t === null ? (t = {
              transitions: null,
              markerInstances: null,
              retryQueue: /* @__PURE__ */ new Set([a])
            }, e.updateQueue = t) : (e = t.retryQueue, e === null ? t.retryQueue = /* @__PURE__ */ new Set([a]) : e.add(a)), Wf(l, a, n)), !1;
        }
        throw Error(d(435, e.tag));
      }
      return Wf(l, a, n), ji(), !1;
    }
    if (el)
      return t = et.current, t !== null ? ((t.flags & 65536) === 0 && (t.flags |= 256), t.flags |= 65536, t.lanes = n, a !== Rc && (l = Error(d(422), { cause: a }), Hn(Ut(l, e)))) : (a !== Rc && (t = Error(d(423), {
        cause: a
      }), Hn(
        Ut(t, e)
      )), l = l.current.alternate, l.flags |= 65536, n &= -n, l.lanes |= n, a = Ut(a, e), n = mf(
        l.stateNode,
        a,
        n
      ), Qc(l, n), ql !== 4 && (ql = 2)), !1;
    var u = Error(d(520), { cause: a });
    if (u = Ut(u, e), lu === null ? lu = [u] : lu.push(u), ql !== 4 && (ql = 2), t === null) return !0;
    a = Ut(a, e), e = t;
    do {
      switch (e.tag) {
        case 3:
          return e.flags |= 65536, l = n & -n, e.lanes |= l, l = mf(e.stateNode, a, l), Qc(e, l), !1;
        case 1:
          if (t = e.type, u = e.stateNode, (e.flags & 128) === 0 && (typeof t.getDerivedStateFromError == "function" || u !== null && typeof u.componentDidCatch == "function" && (Ze === null || !Ze.has(u))))
            return e.flags |= 65536, n &= -n, e.lanes |= n, n = ad(n), nd(
              n,
              l,
              e,
              a
            ), Qc(e, n), !1;
          break;
        case 22:
          if (e.memoizedState !== null)
            return e.flags |= 65536, !1;
      }
      e = e.return;
    } while (e !== null);
    return !1;
  }
  var vf = Error(d(461)), Xl = !1;
  function Ll(l, t, e, a) {
    t.child = l === null ? fr(t, null, e, a) : ha(
      t,
      l.child,
      e,
      a
    );
  }
  function ud(l, t, e, a, n) {
    e = e.render;
    var u = t.ref;
    if ("ref" in a) {
      var i = {};
      for (var c in a)
        c !== "ref" && (i[c] = a[c]);
    } else i = a;
    return oa(t), a = kc(
      l,
      t,
      e,
      i,
      u,
      n
    ), c = Fc(), l !== null && !Xl ? (Wc(l, t, n), be(l, t, n)) : (el && c && Xu(t), t.flags |= 1, Ll(l, t, a, n), t.child);
  }
  function id(l, t, e, a, n) {
    if (l === null) {
      var u = e.type;
      return typeof u == "function" && !Ac(u) && u.defaultProps === void 0 && e.compare === null ? (t.tag = 15, t.type = u, cd(
        l,
        t,
        u,
        a,
        n
      )) : (l = Gu(
        e.type,
        null,
        a,
        t,
        t.mode,
        n
      ), l.ref = t.ref, l.return = t, t.child = l);
    }
    if (u = l.child, !Ef(l, n)) {
      var i = u.memoizedProps;
      if (e = e.compare, e = e !== null ? e : Rn, e(i, a) && l.ref === t.ref)
        return be(l, t, n);
    }
    return t.flags |= 1, l = me(u, a), l.ref = t.ref, l.return = t, t.child = l;
  }
  function cd(l, t, e, a, n) {
    if (l !== null) {
      var u = l.memoizedProps;
      if (Rn(u, a) && l.ref === t.ref)
        if (Xl = !1, t.pendingProps = a = u, Ef(l, n))
          (l.flags & 131072) !== 0 && (Xl = !0);
        else
          return t.lanes = l.lanes, be(l, t, n);
    }
    return hf(
      l,
      t,
      e,
      a,
      n
    );
  }
  function fd(l, t, e, a) {
    var n = a.children, u = l !== null ? l.memoizedState : null;
    if (l === null && t.stateNode === null && (t.stateNode = {
      _visibility: 1,
      _pendingMarkers: null,
      _retryCache: null,
      _transitions: null
    }), a.mode === "hidden") {
      if ((t.flags & 128) !== 0) {
        if (u = u !== null ? u.baseLanes | e : e, l !== null) {
          for (a = t.child = l.child, n = 0; a !== null; )
            n = n | a.lanes | a.childLanes, a = a.sibling;
          a = n & ~u;
        } else a = 0, t.child = null;
        return sd(
          l,
          t,
          u,
          e,
          a
        );
      }
      if ((e & 536870912) !== 0)
        t.memoizedState = { baseLanes: 0, cachePool: null }, l !== null && Ku(
          t,
          u !== null ? u.cachePool : null
        ), u !== null ? rr(t, u) : Zc(), dr(t);
      else
        return a = t.lanes = 536870912, sd(
          l,
          t,
          u !== null ? u.baseLanes | e : e,
          e,
          a
        );
    } else
      u !== null ? (Ku(t, u.cachePool), rr(t, u), Ge(), t.memoizedState = null) : (l !== null && Ku(t, null), Zc(), Ge());
    return Ll(l, t, n, e), t.child;
  }
  function Jn(l, t) {
    return l !== null && l.tag === 22 || t.stateNode !== null || (t.stateNode = {
      _visibility: 1,
      _pendingMarkers: null,
      _retryCache: null,
      _transitions: null
    }), t.sibling;
  }
  function sd(l, t, e, a, n) {
    var u = Yc();
    return u = u === null ? null : { parent: Gl._currentValue, pool: u }, t.memoizedState = {
      baseLanes: e,
      cachePool: u
    }, l !== null && Ku(t, null), Zc(), dr(t), l !== null && sa(l, t, a, !0), t.childLanes = n, null;
  }
  function si(l, t) {
    return t = oi(
      { mode: t.mode, children: t.children },
      l.mode
    ), t.ref = l.ref, l.child = t, t.return = l, t;
  }
  function od(l, t, e) {
    return ha(t, l.child, null, e), l = si(t, t.pendingProps), l.flags |= 2, Ot(t), t.memoizedState = null, l;
  }
  function Ih(l, t, e) {
    var a = t.pendingProps, n = (t.flags & 128) !== 0;
    if (t.flags &= -129, l === null) {
      if (el) {
        if (a.mode === "hidden")
          return l = si(t, a), t.lanes = 536870912, l.memoizedState = { baseLanes: 0, cachePool: null }, Jn(null, l);
        if (Kc(t), (l = Al) ? (l = qm(
          l,
          Bt
        ), l = l !== null && l.data === "&" ? l : null, l !== null && (t.memoizedState = {
          dehydrated: l,
          treeContext: je !== null ? { id: Wt, overflow: It } : null,
          retryLane: 536870912,
          hydrationErrors: null
        }, e = Jo(l), e.return = t, t.child = e, kl = t, Al = null)) : l = null, l === null) throw De(t);
        return t.lanes = 536870912, null;
      }
      return si(t, a);
    }
    var u = l.memoizedState;
    if (u !== null) {
      var i = u.dehydrated;
      if (Kc(t), n)
        if (t.flags & 256)
          t.flags &= -257, t = od(
            l,
            t,
            e
          );
        else if (t.memoizedState !== null)
          t.child = l.child, t.flags |= 128, t = null;
        else throw Error(d(558));
      else if (Xl || sa(l, t, e, !1), n = (e & l.childLanes) !== 0, Xl || n) {
        if (Be.current === null) {
          if (a = zl, a !== null && (i = ks(a, e), i !== 0 && i !== u.retryLane))
            throw u.retryLane = i, ua(l, i), St(a, l, i), vf;
          ji();
        }
        t = od(
          l,
          t,
          e
        );
      } else
        l = u.treeContext, Al = Gt(i.nextSibling), kl = t, el = !0, Ce = null, Bt = !1, l !== null && Fo(t, l), t = si(t, a), t.flags |= 134221824;
      return t;
    }
    return l = me(l.child, {
      mode: a.mode,
      children: a.children
    }), l.ref = t.ref, t.child = l, l.return = t, l;
  }
  function Ja(l, t) {
    var e = t.ref;
    if (e === null)
      l !== null && l.ref !== null && (t.flags |= 4194816);
    else {
      if (typeof e != "function" && typeof e != "object")
        throw Error(d(284));
      (l === null || l.ref !== e) && (t.flags |= 4194816);
    }
  }
  function hf(l, t, e, a, n) {
    return oa(t), e = kc(
      l,
      t,
      e,
      a,
      void 0,
      n
    ), a = Fc(), l !== null && !Xl ? (Wc(l, t, n), be(l, t, n)) : (el && a && Xu(t), t.flags |= 1, Ll(l, t, e, n), t.child);
  }
  function rd(l, t, e, a, n, u) {
    return oa(t), t.updateQueue = null, e = vr(
      t,
      a,
      e,
      n
    ), mr(l), a = Fc(), l !== null && !Xl ? (Wc(l, t, u), be(l, t, u)) : (el && a && Xu(t), t.flags |= 1, Ll(l, t, e, u), t.child);
  }
  function dd(l, t, e, a, n) {
    if (oa(t), t.stateNode === null) {
      var u = Ba, i = e.contextType;
      typeof i == "object" && i !== null && (u = tt(i)), u = new e(a, u), t.memoizedState = u.state !== null && u.state !== void 0 ? u.state : null, u.updater = df, t.stateNode = u, u._reactInternals = t, u = t.stateNode, u.props = a, u.state = t.memoizedState, u.refs = {}, wc(t), i = e.contextType, u.context = typeof i == "object" && i !== null ? tt(i) : Ba, u.state = t.memoizedState, i = e.getDerivedStateFromProps, typeof i == "function" && (rf(
        t,
        e,
        i,
        a
      ), u.state = t.memoizedState), typeof e.getDerivedStateFromProps == "function" || typeof u.getSnapshotBeforeUpdate == "function" || typeof u.UNSAFE_componentWillMount != "function" && typeof u.componentWillMount != "function" || (i = u.state, typeof u.componentWillMount == "function" && u.componentWillMount(), typeof u.UNSAFE_componentWillMount == "function" && u.UNSAFE_componentWillMount(), i !== u.state && df.enqueueReplaceState(u, u.state, null), Qn(t, a, u, n), Xn(), u.state = t.memoizedState), typeof u.componentDidMount == "function" && (t.flags |= 4194308), a = !0;
    } else if (l === null) {
      u = t.stateNode;
      var c = t.memoizedProps, s = ga(e, c);
      u.props = s;
      var y = u.context, p = e.contextType;
      i = Ba, typeof p == "object" && p !== null && (i = tt(p));
      var E = e.getDerivedStateFromProps;
      p = typeof E == "function" || typeof u.getSnapshotBeforeUpdate == "function", c = t.pendingProps !== c, p || typeof u.UNSAFE_componentWillReceiveProps != "function" && typeof u.componentWillReceiveProps != "function" || (c || y !== i) && Ir(
        t,
        u,
        a,
        i
      ), Ue = !1;
      var v = t.memoizedState;
      u.state = v, Qn(t, a, u, n), Xn(), y = t.memoizedState, c || v !== y || Ue ? (typeof E == "function" && (rf(
        t,
        e,
        E,
        a
      ), y = t.memoizedState), (s = Ue || Wr(
        t,
        e,
        s,
        a,
        v,
        y,
        i
      )) ? (p || typeof u.UNSAFE_componentWillMount != "function" && typeof u.componentWillMount != "function" || (typeof u.componentWillMount == "function" && u.componentWillMount(), typeof u.UNSAFE_componentWillMount == "function" && u.UNSAFE_componentWillMount()), typeof u.componentDidMount == "function" && (t.flags |= 4194308)) : (typeof u.componentDidMount == "function" && (t.flags |= 4194308), t.memoizedProps = a, t.memoizedState = y), u.props = a, u.state = y, u.context = i, a = s) : (typeof u.componentDidMount == "function" && (t.flags |= 4194308), a = !1);
    } else {
      u = t.stateNode, Xc(l, t), i = t.memoizedProps, p = ga(e, i), u.props = p, E = t.pendingProps, v = u.context, y = e.contextType, s = Ba, typeof y == "object" && y !== null && (s = tt(y)), c = e.getDerivedStateFromProps, (y = typeof c == "function" || typeof u.getSnapshotBeforeUpdate == "function") || typeof u.UNSAFE_componentWillReceiveProps != "function" && typeof u.componentWillReceiveProps != "function" || (i !== E || v !== s) && Ir(
        t,
        u,
        a,
        s
      ), Ue = !1, v = t.memoizedState, u.state = v, Qn(t, a, u, n), Xn();
      var b = t.memoizedState;
      i !== E || v !== b || Ue || l !== null && l.dependencies !== null && Zu(l.dependencies) ? (typeof c == "function" && (rf(
        t,
        e,
        c,
        a
      ), b = t.memoizedState), (p = Ue || Wr(
        t,
        e,
        p,
        a,
        v,
        b,
        s
      ) || l !== null && l.dependencies !== null && Zu(l.dependencies)) ? (y || typeof u.UNSAFE_componentWillUpdate != "function" && typeof u.componentWillUpdate != "function" || (typeof u.componentWillUpdate == "function" && u.componentWillUpdate(a, b, s), typeof u.UNSAFE_componentWillUpdate == "function" && u.UNSAFE_componentWillUpdate(
        a,
        b,
        s
      )), typeof u.componentDidUpdate == "function" && (t.flags |= 4), typeof u.getSnapshotBeforeUpdate == "function" && (t.flags |= 1024)) : (typeof u.componentDidUpdate != "function" || i === l.memoizedProps && v === l.memoizedState || (t.flags |= 4), typeof u.getSnapshotBeforeUpdate != "function" || i === l.memoizedProps && v === l.memoizedState || (t.flags |= 1024), t.memoizedProps = a, t.memoizedState = b), u.props = a, u.state = b, u.context = s, a = p) : (typeof u.componentDidUpdate != "function" || i === l.memoizedProps && v === l.memoizedState || (t.flags |= 4), typeof u.getSnapshotBeforeUpdate != "function" || i === l.memoizedProps && v === l.memoizedState || (t.flags |= 1024), a = !1);
    }
    return u = a, Ja(l, t), a = (t.flags & 128) !== 0, u || a ? (u = t.stateNode, e = a && typeof e.getDerivedStateFromError != "function" ? null : u.render(), t.flags |= 1, l !== null && a ? (t.child = ha(
      t,
      l.child,
      null,
      n
    ), t.child = ha(
      t,
      null,
      e,
      n
    )) : Ll(l, t, e, n), t.memoizedState = u.state, l = t.child) : l = be(
      l,
      t,
      n
    ), l;
  }
  function md(l, t, e, a) {
    return ca(), t.flags |= 256, Ll(l, t, e, a), t.child;
  }
  var yf = {
    dehydrated: null,
    treeContext: null,
    retryLane: 0,
    hydrationErrors: null
  };
  function gf(l) {
    return { baseLanes: l, cachePool: er() };
  }
  function Sf(l, t, e) {
    return l = l !== null ? l.childLanes & ~e : 0, t && (l |= jt), l;
  }
  function vd(l, t, e) {
    var a = t.pendingProps, n = !1, u = (t.flags & 128) !== 0, i;
    if ((i = u) || (i = l !== null && l.memoizedState === null ? !1 : (at.current & 2) !== 0), i && (n = !0, t.flags &= -129), i = (t.flags & 32) !== 0, t.flags &= -33, l === null) {
      if (el) {
        if (n ? Ye(t) : Ge(), (l = Al) ? (l = qm(
          l,
          Bt
        ), l = l !== null && l.data !== "&" ? l : null, l !== null && (t.memoizedState = {
          dehydrated: l,
          treeContext: je !== null ? { id: Wt, overflow: It } : null,
          retryLane: 536870912,
          hydrationErrors: null
        }, e = Jo(l), e.return = t, t.child = e, kl = t, Al = null)) : l = null, l === null) throw De(t);
        return gs(l) ? t.lanes = 32 : t.lanes = 536870912, null;
      }
      return u = a.children, a = a.fallback, n ? (Ge(), n = t.mode, u = oi(
        { mode: "hidden", children: u },
        n
      ), a = ia(
        a,
        n,
        e,
        null
      ), u.return = t, a.return = t, u.sibling = a, t.child = u, a = t.child, a.memoizedState = gf(e), a.childLanes = Sf(
        l,
        i,
        e
      ), t.memoizedState = yf, Jn(null, a)) : (Ye(t), bf(t, u));
    }
    var c = l.memoizedState;
    if (c !== null) {
      var s = c.dehydrated;
      if (s !== null)
        return Ph(
          l,
          t,
          u,
          i,
          a,
          s,
          c,
          e
        );
    }
    return n ? (Ge(), n = a.fallback, u = t.mode, c = l.child, s = c.sibling, a = me(c, {
      mode: "hidden",
      children: a.children
    }), a.subtreeFlags = c.subtreeFlags & 1206910976, s !== null ? n = me(s, n) : (n = ia(
      n,
      u,
      e,
      null
    ), n.flags |= 2), n.return = t, a.return = t, a.sibling = n, t.child = a, Jn(null, a), a = t.child, n = l.child.memoizedState, n === null ? n = gf(e) : (u = n.cachePool, u !== null ? (c = Gl._currentValue, u = u.parent !== c ? { parent: c, pool: c } : u) : u = er(), n = {
      baseLanes: n.baseLanes | e,
      cachePool: u
    }), a.memoizedState = n, a.childLanes = Sf(
      l,
      i,
      e
    ), t.memoizedState = yf, Jn(l.child, a)) : (Ye(t), e = l.child, l = e.sibling, e = me(e, {
      mode: "visible",
      children: a.children
    }), e.return = t, e.sibling = null, l !== null && (i = t.deletions, i === null ? (t.deletions = [l], t.flags |= 16) : i.push(l)), t.child = e, t.memoizedState = null, e);
  }
  function bf(l, t) {
    return t = oi(
      { mode: "visible", children: t },
      l.mode
    ), t.return = l, l.child = t;
  }
  function oi(l, t) {
    return l = vt(22, l, null, t), l.lanes = 0, l;
  }
  function ri(l, t, e) {
    return ha(t, l.child, null, e), l = bf(
      t,
      t.pendingProps.children
    ), l.flags |= 2, t.memoizedState = null, l;
  }
  function Ph(l, t, e, a, n, u, i, c) {
    if (e)
      return t.flags & 256 ? (Ye(t), t.flags &= -257, ri(
        l,
        t,
        c
      )) : t.memoizedState !== null ? (Ge(), t.child = l.child, t.flags |= 128, null) : (Ge(), u = n.fallback, i = t.mode, n = oi(
        { mode: "visible", children: n.children },
        i
      ), u = ia(
        u,
        i,
        c,
        null
      ), u.flags |= 2, n.return = t, u.return = t, n.sibling = u, t.child = n, ha(t, l.child, null, c), n = t.child, n.memoizedState = gf(c), n.childLanes = Sf(
        l,
        a,
        c
      ), t.memoizedState = yf, Jn(null, n));
    if (Ye(t), gs(u)) {
      if (a = u.nextSibling && u.nextSibling.dataset, a) var s = a.dgst;
      return a = s, a !== "" && (n = Error(d(419)), n.stack = "", n.digest = a, Hn({ value: n, source: null, stack: null })), ri(
        l,
        t,
        c
      );
    }
    if (Xl || sa(l, t, c, !1), a = (c & l.childLanes) !== 0, Xl || a) {
      if (Be.current !== null)
        return ri(
          l,
          t,
          c
        );
      if (a = zl, a !== null && (n = ks(
        a,
        c
      ), n !== 0 && n !== i.retryLane))
        throw i.retryLane = n, ua(l, n), St(a, l, n), vf;
      return ys(u) || ji(), ri(
        l,
        t,
        c
      );
    }
    return ys(u) ? (t.flags |= 192, t.child = l.child, null) : (l = i.treeContext, Al = Gt(u.nextSibling), kl = t, el = !0, Ce = null, Bt = !1, l !== null && Fo(t, l), t = bf(
      t,
      n.children
    ), t.flags |= 134221824, t);
  }
  function hd(l, t, e) {
    l.lanes |= t;
    var a = l.alternate;
    a !== null && (a.lanes |= t), Vu(l.return, t, e);
  }
  function yd(l) {
    for (var t = null; l !== null; ) {
      var e = l.alternate;
      e !== null && Iu(e) === null && (t = l), l = l.sibling;
    }
    return t;
  }
  function di(l, t, e, a, n, u) {
    var i = l.memoizedState;
    i === null ? l.memoizedState = {
      isBackwards: t,
      rendering: null,
      renderingStartTime: 0,
      last: a,
      tail: e,
      tailMode: n,
      treeForkCount: u
    } : (i.isBackwards = t, i.rendering = null, i.renderingStartTime = 0, i.last = a, i.tail = e, i.tailMode = n, i.treeForkCount = u);
  }
  function pf(l) {
    var t = l.child;
    for (l.child = null; t !== null; ) {
      var e = t.sibling;
      t.sibling = l.child, l.child = t, t = e;
    }
  }
  function Tf(l, t, e) {
    var a = t.pendingProps, n = a.revealOrder, u = a.tail;
    a = a.children;
    var i = at.current;
    if (t.flags & 128)
      return Vn(t, i), null;
    var c = (i & 2) !== 0;
    if (c ? (i = i & 1 | 2, t.flags |= 128) : i &= 1, Vn(t, i), n === "backwards" && l !== null ? (pf(l), Ll(l, t, a, e), pf(l)) : Ll(l, t, a, e), a = el ? Un : 0, !c && l !== null && (l.flags & 128) !== 0)
      l: for (l = t.child; l !== null; ) {
        if (l.tag === 13)
          l.memoizedState !== null && hd(l, e, t);
        else if (l.tag === 19)
          hd(l, e, t);
        else if (l.child !== null) {
          l.child.return = l, l = l.child;
          continue;
        }
        if (l === t) break l;
        for (; l.sibling === null; ) {
          if (l.return === null || l.return === t)
            break l;
          l = l.return;
        }
        l.sibling.return = l.return, l = l.sibling;
      }
    switch (n) {
      case "backwards":
        e = yd(t.child), e === null ? (n = t.child, t.child = null) : (n = e.sibling, e.sibling = null, pf(t)), di(
          t,
          !0,
          n,
          null,
          u,
          a
        );
        break;
      case "unstable_legacy-backwards":
        for (e = null, n = t.child, t.child = null; n !== null; ) {
          if (l = n.alternate, l !== null && Iu(l) === null) {
            t.child = n;
            break;
          }
          l = n.sibling, n.sibling = e, e = n, n = l;
        }
        di(
          t,
          !0,
          e,
          null,
          u,
          a
        );
        break;
      case "together":
        di(
          t,
          !1,
          null,
          null,
          void 0,
          a
        );
        break;
      case "independent":
        t.memoizedState = null;
        break;
      default:
        e = yd(t.child), e === null ? (n = t.child, t.child = null) : (n = e.sibling, e.sibling = null), di(
          t,
          !1,
          n,
          e,
          u,
          a
        );
    }
    return t.child;
  }
  function gd(l, t, e) {
    var a = t.pendingProps;
    return Re(t, t.type, a.value), Ll(l, t, a.children, e), t.child;
  }
  function be(l, t, e) {
    if (l !== null && (t.dependencies = l.dependencies), Ve |= t.lanes, (e & t.childLanes) === 0)
      if (l !== null) {
        if (sa(
          l,
          t,
          e,
          !1
        ), (e & t.childLanes) === 0)
          return null;
      } else return null;
    if (l !== null && t.child !== l.child)
      throw Error(d(153));
    if (t.child !== null) {
      for (l = t.child, e = me(l, l.pendingProps), t.child = e, e.return = t; l.sibling !== null; )
        l = l.sibling, e = e.sibling = me(l, l.pendingProps), e.return = t;
      e.sibling = null;
    }
    return t.child;
  }
  function Ef(l, t) {
    return (l.lanes & t) !== 0 ? !0 : (l = l.dependencies, !!(l !== null && Zu(l)));
  }
  function l0(l, t, e) {
    switch (t.tag) {
      case 3:
        gu(t, t.stateNode.containerInfo), Re(t, Gl, l.memoizedState.cache), ca();
        break;
      case 27:
      case 5:
        $i(t);
        break;
      case 4:
        gu(t, t.stateNode.containerInfo);
        break;
      case 10:
        Re(
          t,
          t.type,
          t.memoizedProps.value
        );
        break;
      case 31:
        if (t.memoizedState !== null)
          return t.flags |= 128, Kc(t), null;
        break;
      case 13:
        var a = t.memoizedState;
        if (a !== null) {
          if (a.dehydrated !== null)
            return Ye(t), t.flags |= 128, null;
          a = sa(
            l,
            t,
            e,
            !1
          );
          var n = t.child.childLanes;
          return a || (e & n) !== 0 ? vd(l, t, e) : (Ye(t), l = be(
            l,
            t,
            e
          ), l !== null ? l.sibling : null);
        }
        Ye(t);
        break;
      case 19:
        if (t.flags & 128)
          return Tf(
            l,
            t,
            e
          );
        if (n = (l.flags & 128) !== 0, a = (e & t.childLanes) !== 0, a || (sa(
          l,
          t,
          e,
          !1
        ), a = (e & t.childLanes) !== 0), n) {
          if (a)
            return Tf(
              l,
              t,
              e
            );
          t.flags |= 128;
        }
        if (n = t.memoizedState, n !== null && (n.rendering = null, n.tail = null, n.lastEffect = null), Vn(t, at.current), a) break;
        return null;
      case 22:
        return t.lanes = 0, fd(
          l,
          t,
          e,
          t.pendingProps
        );
      case 24:
        Re(t, Gl, l.memoizedState.cache);
    }
    return be(l, t, e);
  }
  function Sd(l, t, e) {
    if (l !== null)
      if (l.memoizedProps !== t.pendingProps)
        Xl = !0;
      else {
        if (!Ef(l, e) && (t.flags & 128) === 0)
          return Xl = !1, l0(
            l,
            t,
            e
          );
        Xl = (l.flags & 131072) !== 0;
      }
    else
      Xl = !1, el && (t.flags & 1048576) !== 0 && ko(t, Un, t.index);
    switch (t.lanes = 0, t.tag) {
      case 16:
        l: {
          var a = t.pendingProps;
          if (l = ma(t.elementType), t.type = l, typeof l == "function")
            Ac(l) ? (a = ga(l, a), t.tag = 1, t = dd(
              null,
              t,
              l,
              a,
              e
            )) : (t.tag = 0, t = hf(
              null,
              t,
              l,
              a,
              e
            ));
          else {
            if (l != null) {
              var n = l.$$typeof;
              if (n === R) {
                t.tag = 11, t = ud(
                  null,
                  t,
                  l,
                  a,
                  e
                );
                break l;
              } else if (n === Sl) {
                t.tag = 14, t = id(
                  null,
                  t,
                  l,
                  a,
                  e
                );
                break l;
              } else if (n === al) {
                t.tag = 10, t.type = l, t = gd(
                  null,
                  t,
                  e
                );
                break l;
              }
            }
            throw t = dl(l) || l, Error(d(306, t, ""));
          }
        }
        return t;
      case 0:
        return hf(
          l,
          t,
          t.type,
          t.pendingProps,
          e
        );
      case 1:
        return a = t.type, n = ga(
          a,
          t.pendingProps
        ), dd(
          l,
          t,
          a,
          n,
          e
        );
      case 3:
        l: {
          if (gu(
            t,
            t.stateNode.containerInfo
          ), l === null) throw Error(d(387));
          a = t.pendingProps;
          var u = t.memoizedState;
          n = u.element, Xc(l, t), Qn(t, a, null, e);
          var i = t.memoizedState;
          if (a = i.cache, Re(t, Gl, a), a !== u.cache && Hc(
            t,
            [Gl],
            e,
            !0
          ), Xn(), a = i.element, u.isDehydrated)
            if (u = {
              element: a,
              isDehydrated: !1,
              cache: i.cache
            }, t.updateQueue.baseState = u, t.memoizedState = u, t.flags & 256) {
              t = md(
                l,
                t,
                a,
                e
              );
              break l;
            } else if (a !== n) {
              n = Ut(
                Error(d(424)),
                t
              ), Hn(n), t = md(
                l,
                t,
                a,
                e
              );
              break l;
            } else
              for (l = t.stateNode.containerInfo, l.nodeType === 9 ? l = l.body : l = l.nodeName === "HTML" ? l.ownerDocument.body : l, Al = Gt(l.firstChild), kl = t, el = !0, Ce = null, Bt = !0, e = fr(
                t,
                null,
                a,
                e
              ), t.child = e; e; )
                e.flags = e.flags & -3 | 134221824, e = e.sibling;
          else {
            if (ca(), a === n) {
              t = be(
                l,
                t,
                e
              );
              break l;
            }
            Ll(l, t, a, e);
          }
          t = t.child;
        }
        return t;
      case 26:
        return Ja(l, t), l === null ? (e = Vm(
          t.type,
          null,
          t.pendingProps,
          null
        )) ? t.memoizedState = e : el || (t.stateNode = Em(
          t.type,
          t.pendingProps,
          _e.current,
          t
        )) : t.memoizedState = Vm(
          t.type,
          l.memoizedProps,
          t.pendingProps,
          l.memoizedState
        ), null;
      case 27:
        return $i(t), l === null && el && (a = t.stateNode = Gm(
          t.type,
          t.pendingProps,
          _e.current
        ), kl = t, Bt = !0, n = Al, Je(t.type) ? (Ss = n, Al = Gt(a.firstChild)) : Al = n), Ll(
          l,
          t,
          t.pendingProps.children,
          e
        ), Ja(l, t), l === null && (t.flags |= 4194304), t.child;
      case 5:
        return l === null && el && ((n = a = Al) && (a = $0(
          a,
          t.type,
          t.pendingProps,
          Bt
        ), a !== null ? (t.stateNode = a, kl = t, Al = Gt(a.firstChild), Bt = !1, n = !0) : n = !1), n || De(t)), $i(t), n = t.type, u = t.pendingProps, i = l !== null ? l.memoizedProps : null, a = u.children, ss(n, u) ? a = null : i !== null && ss(n, i) && (t.flags |= 32), t.memoizedState !== null && (n = kc(
          l,
          t,
          Vh,
          null,
          null,
          e
        ), dn._currentValue = n), Ja(l, t), Ll(l, t, a, e), t.child;
      case 6:
        return l === null && el && ((l = e = Al) && (e = k0(
          e,
          t.pendingProps,
          Bt
        ), e !== null ? (t.stateNode = e, kl = t, Al = null, l = !0) : l = !1), l || De(t)), null;
      case 13:
        return vd(l, t, e);
      case 4:
        return gu(
          t,
          t.stateNode.containerInfo
        ), a = t.pendingProps, l === null ? t.child = ha(
          t,
          null,
          a,
          e
        ) : Ll(l, t, a, e), t.child;
      case 11:
        return ud(
          l,
          t,
          t.type,
          t.pendingProps,
          e
        );
      case 7:
        return a = t.pendingProps, Ja(l, t), Ll(l, t, a, e), t.child;
      case 8:
        return Ll(
          l,
          t,
          t.pendingProps.children,
          e
        ), t.child;
      case 12:
        return Ll(
          l,
          t,
          t.pendingProps.children,
          e
        ), t.child;
      case 10:
        return gd(l, t, e);
      case 9:
        return n = t.type._context, a = t.pendingProps.children, oa(t), n = tt(n), a = a(n), t.flags |= 1, Ll(l, t, a, e), t.child;
      case 14:
        return id(
          l,
          t,
          t.type,
          t.pendingProps,
          e
        );
      case 15:
        return cd(
          l,
          t,
          t.type,
          t.pendingProps,
          e
        );
      case 19:
        return Tf(l, t, e);
      case 31:
        return Ih(l, t, e);
      case 22:
        return fd(
          l,
          t,
          e,
          t.pendingProps
        );
      case 24:
        return oa(t), a = tt(Gl), l === null ? (n = Yc(), n === null && (n = zl, u = qc(), n.pooledCache = u, u.refCount++, u !== null && (n.pooledCacheLanes |= e), n = u), t.memoizedState = { parent: a, cache: n }, wc(t), Re(t, Gl, n)) : ((l.lanes & e) !== 0 && (Xc(l, t), Qn(t, null, null, e), Xn()), n = l.memoizedState, u = t.memoizedState, n.parent !== a ? (n = { parent: a, cache: a }, t.memoizedState = n, t.lanes === 0 && (t.memoizedState = t.updateQueue.baseState = n), Re(t, Gl, a)) : (a = u.cache, Re(t, Gl, a), a !== n.cache && Hc(
          t,
          [Gl],
          e,
          !0
        ))), Ll(
          l,
          t,
          t.pendingProps.children,
          e
        ), t.child;
      case 30:
        return t.stateNode === null && (t.stateNode = {
          autoName: null,
          paired: null,
          clones: null,
          ref: null
        }), a = t.pendingProps, a.name != null && a.name !== "auto" ? t.flags |= l === null ? 18882560 : 18874368 : el && Xu(t), l !== null && l.memoizedProps.name !== a.name ? t.flags |= 4194816 : Ja(l, t), Ll(l, t, a.children, e), t.child;
      case 29:
        throw t.pendingProps;
    }
    throw Error(d(156, t.tag));
  }
  function pe(l) {
    l.flags |= 4;
  }
  function Nf(l, t, e, a, n) {
    var u;
    if ((u = (l.mode & 32) !== 0) && (u = e === null ? Jm(t, a) : Jm(t, a) && (a.src !== e.src || a.srcSet !== e.srcSet)), u) {
      if (l.flags |= 16777216, (n & 335544128) === n)
        if (l.stateNode.complete) l.flags |= 8192;
        else if (Pd()) l.flags |= 8192;
        else
          throw va = $u, Gc;
    } else l.flags &= -16777217;
  }
  function bd(l, t) {
    if (t.type !== "stylesheet" || (t.state.loading & 4) !== 0)
      l.flags &= -16777217;
    else if (l.flags |= 16777216, !$m(t))
      if (Pd()) l.flags |= 8192;
      else
        throw va = $u, Gc;
  }
  function mi(l, t) {
    t !== null && (l.flags |= 4), l.flags & 16384 && (t = l.tag !== 22 ? Ks() : 536870912, l.lanes |= t, Ia |= t);
  }
  function $n(l, t) {
    if (!el)
      switch (l.tailMode) {
        case "visible":
          break;
        case "collapsed":
          for (var e = l.tail, a = null; e !== null; )
            e.alternate !== null && (a = e), e = e.sibling;
          a === null ? t || l.tail === null ? l.tail = null : l.tail.sibling = null : a.sibling = null;
          break;
        default:
          for (t = l.tail, e = null; t !== null; )
            t.alternate !== null && (e = t), t = t.sibling;
          e === null ? l.tail = null : e.sibling = null;
      }
  }
  function jl(l) {
    var t = l.alternate !== null && l.alternate.child === l.child, e = 0, a = 0;
    if (t)
      for (var n = l.child; n !== null; )
        e |= n.lanes | n.childLanes, a |= n.subtreeFlags & 1206910976, a |= n.flags & 1206910976, n.return = l, n = n.sibling;
    else
      for (n = l.child; n !== null; )
        e |= n.lanes | n.childLanes, a |= n.subtreeFlags, a |= n.flags, n.return = l, n = n.sibling;
    return l.subtreeFlags |= a, l.childLanes = e, t;
  }
  function t0(l, t, e) {
    var a = t.pendingProps;
    switch (Dc(t), t.tag) {
      case 16:
      case 15:
      case 0:
      case 11:
      case 7:
      case 8:
      case 12:
      case 9:
      case 14:
        return jl(t), null;
      case 1:
        return jl(t), null;
      case 3:
        return e = t.stateNode, a = null, l !== null && (a = l.memoizedState.cache), t.memoizedState.cache !== a && (t.flags |= 2048), ye(Gl), _a(), e.pendingContext && (e.context = e.pendingContext, e.pendingContext = null), (l === null || l.child === null) && (wa(t) ? pe(t) : l === null || l.memoizedState.isDehydrated && (t.flags & 256) === 0 || (t.flags |= 1024, Mc())), jl(t), null;
      case 26:
        var n = t.type, u = t.memoizedState;
        return l === null ? (pe(t), u !== null ? (jl(t), bd(t, u)) : (jl(t), Nf(
          t,
          n,
          null,
          a,
          e
        ))) : u ? u !== l.memoizedState ? (pe(t), jl(t), bd(t, u)) : (jl(t), t.flags &= -16777217) : (l = l.memoizedProps, l !== a && pe(t), jl(t), Nf(
          t,
          n,
          l,
          a,
          e
        )), null;
      case 27:
        if (Su(t), e = _e.current, n = t.type, l !== null && t.stateNode != null)
          l.memoizedProps !== a && pe(t);
        else {
          if (!a) {
            if (t.stateNode === null)
              throw Error(d(166));
            return jl(t), t.subtreeFlags &= -33554433, null;
          }
          l = kt.current, wa(t) ? Wo(t) : (l = Gm(n, a, e), t.stateNode = l, pe(t));
        }
        return jl(t), t.subtreeFlags &= -33554433, null;
      case 5:
        if (Su(t), n = t.type, l !== null && t.stateNode != null)
          l.memoizedProps !== a && pe(t);
        else {
          if (!a) {
            if (t.stateNode === null)
              throw Error(d(166));
            return jl(t), t.subtreeFlags &= -33554433, null;
          }
          if (u = kt.current, wa(t))
            Wo(t);
          else {
            var i = uu(
              _e.current
            );
            switch (u) {
              case 1:
                u = i.createElementNS(
                  "http://www.w3.org/2000/svg",
                  n
                );
                break;
              case 2:
                u = i.createElementNS(
                  "http://www.w3.org/1998/Math/MathML",
                  n
                );
                break;
              default:
                switch (n) {
                  case "svg":
                    u = i.createElementNS(
                      "http://www.w3.org/2000/svg",
                      n
                    );
                    break;
                  case "math":
                    u = i.createElementNS(
                      "http://www.w3.org/1998/Math/MathML",
                      n
                    );
                    break;
                  case "script":
                    u = i.createElement("div"), u.innerHTML = "<script><\/script>", u = u.removeChild(
                      u.firstChild
                    );
                    break;
                  case "select":
                    u = typeof a.is == "string" ? i.createElement("select", {
                      is: a.is
                    }) : i.createElement("select"), a.multiple ? u.multiple = !0 : a.size && (u.size = a.size);
                    break;
                  default:
                    u = typeof a.is == "string" ? i.createElement(n, { is: a.is }) : i.createElement(n);
                }
            }
            u[lt] = t, u[mt] = a;
            l: for (i = t.child; i !== null; ) {
              if (i.tag === 5 || i.tag === 6)
                u.appendChild(i.stateNode);
              else if (i.tag !== 4 && i.tag !== 27 && i.child !== null) {
                i.child.return = i, i = i.child;
                continue;
              }
              if (i === t) break l;
              for (; i.sibling === null; ) {
                if (i.return === null || i.return === t)
                  break l;
                i = i.return;
              }
              i.sibling.return = i.return, i = i.sibling;
            }
            t.stateNode = u;
            l: switch (ut(u, n, a), n) {
              case "button":
              case "input":
              case "select":
              case "textarea":
                a = !!a.autoFocus;
                break l;
              case "img":
                a = !0;
                break l;
              default:
                a = !1;
            }
            a && pe(t);
          }
        }
        return jl(t), t.subtreeFlags &= -33554433, Nf(
          t,
          t.type,
          l === null ? null : l.memoizedProps,
          t.pendingProps,
          e
        ), null;
      case 6:
        if (l && t.stateNode != null)
          l.memoizedProps !== a && pe(t);
        else {
          if (typeof a != "string" && t.stateNode === null)
            throw Error(d(166));
          if (l = _e.current, wa(t)) {
            if (l = t.stateNode, e = t.memoizedProps, a = null, n = kl, n !== null)
              switch (n.tag) {
                case 27:
                case 5:
                  a = n.memoizedProps;
              }
            l[lt] = t, l = !!(l.nodeValue === e || a !== null && a.suppressHydrationWarning === !0 || Sm(l.nodeValue, e)), l || De(t, !0);
          } else
            l = uu(l).createTextNode(
              a
            ), l[lt] = t, t.stateNode = l;
        }
        return jl(t), null;
      case 31:
        if (e = t.memoizedState, l === null || l.memoizedState !== null) {
          if (a = wa(t), e !== null) {
            if (l === null) {
              if (!a) throw Error(d(318));
              if (l = t.memoizedState, l = l !== null ? l.dehydrated : null, !l) throw Error(d(557));
              l[lt] = t;
            } else
              ca(), (t.flags & 128) === 0 && (t.memoizedState = null), t.flags |= 4;
            jl(t), l = !1;
          } else
            e = Mc(), l !== null && l.memoizedState !== null && (l.memoizedState.hydrationErrors = e), l = !0;
          if (!l)
            return t.flags & 256 ? (Ot(t), t) : (Ot(t), null);
          if ((t.flags & 128) !== 0)
            throw Error(d(558));
        }
        return jl(t), null;
      case 13:
        if (a = t.memoizedState, l === null || l.memoizedState !== null && l.memoizedState.dehydrated !== null) {
          if (n = wa(t), a !== null && a.dehydrated !== null) {
            if (l === null) {
              if (!n) throw Error(d(318));
              if (n = t.memoizedState, n = n !== null ? n.dehydrated : null, !n) throw Error(d(317));
              n[lt] = t;
            } else
              ca(), (t.flags & 128) === 0 && (t.memoizedState = null), t.flags |= 4;
            jl(t), n = !1;
          } else
            n = Mc(), l !== null && l.memoizedState !== null && (l.memoizedState.hydrationErrors = n), n = !0;
          if (!n)
            return t.flags & 256 ? (Ot(t), t) : (Ot(t), null);
        }
        return Ot(t), (t.flags & 128) !== 0 ? (t.lanes = e, t) : (e = a !== null, l = l !== null && l.memoizedState !== null, e && (a = t.child, n = null, a.alternate !== null && a.alternate.memoizedState !== null && a.alternate.memoizedState.cachePool !== null && (n = a.alternate.memoizedState.cachePool.pool), u = null, a.memoizedState !== null && a.memoizedState.cachePool !== null && (u = a.memoizedState.cachePool.pool), u !== n && (a.flags |= 2048)), e !== l && e && (t.child.flags |= 8192), mi(t, t.updateQueue), jl(t), null);
      case 4:
        return _a(), l === null && ns(t.stateNode.containerInfo), t.flags |= 67108864, jl(t), null;
      case 10:
        return ye(t.type), jl(t), null;
      case 19:
        if (Jc(t), a = t.memoizedState, a === null) return jl(t), null;
        if (n = (t.flags & 128) !== 0, u = a.rendering, u === null)
          if (n) $n(a, !1);
          else {
            if (ql !== 0 || l !== null && (l.flags & 128) !== 0)
              for (l = t.child; l !== null; ) {
                if (u = Iu(l), u !== null) {
                  for (t.flags |= 128, $n(a, !1), l = u.updateQueue, t.updateQueue = l, mi(t, l), t.subtreeFlags = 0, l = e, e = t.child; e !== null; )
                    Ko(e, l), e = e.sibling;
                  return Vn(
                    t,
                    at.current & 1 | 2
                  ), el && ve(t, a.treeForkCount), t.child;
                }
                l = l.sibling;
              }
            a.tail !== null && Tt() > zi && (t.flags |= 128, n = !0, $n(a, !1), t.lanes = 4194304);
          }
        else {
          if (!n)
            if (l = Iu(u), l !== null) {
              if (t.flags |= 128, n = !0, l = l.updateQueue, t.updateQueue = l, mi(t, l), $n(a, !0), a.tail === null && a.tailMode !== "collapsed" && a.tailMode !== "visible" && !u.alternate && !el)
                return jl(t), null;
            } else
              2 * Tt() - a.renderingStartTime > zi && e !== 536870912 && (t.flags |= 128, n = !0, $n(a, !1), t.lanes = 4194304);
          a.isBackwards ? (u.sibling = t.child, t.child = u) : (l = a.last, l !== null ? l.sibling = u : t.child = u, a.last = u);
        }
        if (a.tail !== null) {
          l = a.tail;
          l: {
            for (e = l; e !== null; ) {
              if (e.alternate !== null) {
                e = !1;
                break l;
              }
              e = e.sibling;
            }
            e = !0;
          }
          return a.rendering = l, a.tail = l.sibling, a.renderingStartTime = Tt(), l.sibling = null, u = at.current, u = n ? u & 1 | 2 : u & 1, a.tailMode === "visible" || a.tailMode === "collapsed" || !e || el ? Vn(t, u) : (e = u, xl(et, t), xl(at, e), ft === null && (ft = t)), el && ve(t, a.treeForkCount), l;
        }
        return jl(t), null;
      case 22:
      case 23:
        return Ot(t), Lc(), a = t.memoizedState !== null, l !== null ? l.memoizedState !== null !== a && (t.flags |= 8192) : a && (t.flags |= 8192), a ? (e & 536870912) !== 0 && (t.flags & 128) === 0 && (jl(t), t.subtreeFlags & 6 && (t.flags |= 8192)) : jl(t), e = t.updateQueue, e !== null && mi(t, e.retryQueue), e = null, l !== null && l.memoizedState !== null && l.memoizedState.cachePool !== null && (e = l.memoizedState.cachePool.pool), a = null, t.memoizedState !== null && t.memoizedState.cachePool !== null && (a = t.memoizedState.cachePool.pool), a !== e && (t.flags |= 2048), l !== null && Pl(da), null;
      case 24:
        return e = null, l !== null && (e = l.memoizedState.cache), t.memoizedState.cache !== e && (t.flags |= 2048), ye(Gl), jl(t), null;
      case 25:
        return null;
      case 30:
        return t.flags |= 33554432, jl(t), null;
    }
    throw Error(d(156, t.tag));
  }
  function e0(l, t) {
    switch (Dc(t), t.tag) {
      case 1:
        return l = t.flags, l & 65536 ? (t.flags = l & -65537 | 128, t) : null;
      case 3:
        return ye(Gl), _a(), l = t.flags, (l & 65536) !== 0 && (l & 128) === 0 ? (t.flags = l & -65537 | 128, t) : null;
      case 26:
      case 27:
      case 5:
        return Su(t), null;
      case 31:
        if (t.memoizedState !== null) {
          if (Ot(t), t.alternate === null)
            throw Error(d(340));
          ca();
        }
        return l = t.flags, l & 65536 ? (t.flags = l & -65537 | 128, t) : null;
      case 13:
        if (Ot(t), l = t.memoizedState, l !== null && l.dehydrated !== null) {
          if (t.alternate === null)
            throw Error(d(340));
          ca();
        }
        return l = t.flags, l & 65536 ? (t.flags = l & -65537 | 128, t) : null;
      case 19:
        return Jc(t), l = t.flags, l & 65536 ? (t.flags = l & -65537 | 128, l = t.memoizedState, l !== null && (l.rendering = null, l.tail = null), t.flags |= 4, t) : null;
      case 4:
        return _a(), null;
      case 10:
        return ye(t.type), null;
      case 22:
      case 23:
        return Ot(t), Lc(), l !== null && Pl(da), l = t.flags, l & 65536 ? (t.flags = l & -65537 | 128, t) : null;
      case 24:
        return ye(Gl), null;
      case 25:
        return null;
      default:
        return null;
    }
  }
  function pd(l, t) {
    switch (Dc(t), t.tag) {
      case 3:
        ye(Gl), _a();
        break;
      case 26:
      case 27:
      case 5:
        Su(t);
        break;
      case 4:
        _a();
        break;
      case 31:
        t.memoizedState !== null && Ot(t);
        break;
      case 13:
        Ot(t);
        break;
      case 19:
        Jc(t);
        break;
      case 10:
        ye(t.type);
        break;
      case 22:
      case 23:
        Ot(t), Lc(), l !== null && Pl(da);
        break;
      case 24:
        ye(Gl);
    }
  }
  function kn(l, t) {
    try {
      var e = t.updateQueue, a = e !== null ? e.lastEffect : null;
      if (a !== null) {
        var n = a.next;
        e = n;
        do {
          if ((e.tag & l) === l) {
            a = void 0;
            var u = e.create, i = e.inst;
            a = u(), i.destroy = a;
          }
          e = e.next;
        } while (e !== n);
      }
    } catch (c) {
      Tl(t, t.return, c);
    }
  }
  function we(l, t, e) {
    try {
      var a = t.updateQueue, n = a !== null ? a.lastEffect : null;
      if (n !== null) {
        var u = n.next;
        a = u;
        do {
          if ((a.tag & l) === l) {
            var i = a.inst, c = i.destroy;
            if (c !== void 0) {
              i.destroy = void 0, n = t;
              var s = e, y = c;
              try {
                y();
              } catch (p) {
                Tl(
                  n,
                  s,
                  p
                );
              }
            }
          }
          a = a.next;
        } while (a !== u);
      }
    } catch (p) {
      Tl(t, t.return, p);
    }
  }
  function Td(l) {
    var t = l.updateQueue;
    if (t !== null) {
      var e = l.stateNode;
      try {
        or(t, e);
      } catch (a) {
        Tl(l, l.return, a);
      }
    }
  }
  function Ed(l, t, e) {
    e.props = ga(
      l.type,
      l.memoizedProps
    ), e.state = l.memoizedState;
    try {
      e.componentWillUnmount();
    } catch (a) {
      Tl(l, t, a);
    }
  }
  function Pt(l, t) {
    try {
      var e = l.ref;
      if (e !== null) {
        switch (l.tag) {
          case 26:
          case 27:
          case 5:
            var a = l.stateNode;
            break;
          case 30:
            var n = l.stateNode, u = re(l.memoizedProps, n);
            (n.ref === null || n.ref.name !== u) && (n.ref = jm(u)), a = n.ref;
            break;
          case 7:
            if (l.stateNode === null) {
              var i = new Dt(l);
              g(
                l.child,
                !1,
                K0,
                i,
                void 0,
                void 0
              ), l.stateNode = i;
            }
            a = l.stateNode;
            break;
          default:
            a = l.stateNode;
        }
        typeof e == "function" ? l.refCleanup = e(a) : e.current = a;
      }
    } catch (c) {
      Tl(l, t, c);
    }
  }
  function nt(l, t) {
    var e = l.ref, a = l.refCleanup;
    if (e !== null)
      if (typeof a == "function")
        try {
          a();
        } catch (n) {
          Tl(l, t, n);
        } finally {
          l.refCleanup = null, l = l.alternate, l != null && (l.refCleanup = null);
        }
      else if (typeof e == "function")
        try {
          e(null);
        } catch (n) {
          Tl(l, t, n);
        }
      else e.current = null;
  }
  function vi(l, t) {
    if ((l.tag === 5 || l.tag === 27 || l.tag === 6) && l.alternate === null && t !== null)
      for (var e = 0; e < t.length; e++)
        Hm(
          l.stateNode,
          t[e]
        );
  }
  function Nd(l) {
    for (var t = l.return; t !== null && (zf(t) && Hm(l.stateNode, t.stateNode), !_f(t)); )
      t = t.return;
  }
  function Fn(l) {
    for (var t = l.return; t !== null && (zf(t) && J0(l.stateNode, t.stateNode), !_f(t)); )
      t = t.return;
  }
  function _f(l) {
    return l.tag === 5 || l.tag === 3 || l.tag === 27;
  }
  function zf(l) {
    return l && l.tag === 7 && l.stateNode !== null;
  }
  function Of(l) {
    var t = l.type, e = l.memoizedProps, a = l.stateNode;
    try {
      l: switch (t) {
        case "button":
        case "input":
        case "select":
        case "textarea":
          e.autoFocus && a.focus();
          break l;
        case "img":
          e.src ? a.src = e.src : e.srcSet && (a.srcset = e.srcSet);
      }
    } catch (n) {
      Tl(l, l.return, n);
    }
  }
  function xf(l, t, e) {
    try {
      var a = l.stateNode;
      A0(a, l.type, e, t), a[mt] = t;
    } catch (n) {
      Tl(l, l.return, n);
    }
  }
  function _d(l) {
    return l.tag === 5 || l.tag === 3 || l.tag === 26 || l.tag === 27 && Je(l.type) || l.tag === 4;
  }
  function Af(l) {
    l: for (; ; ) {
      for (; l.sibling === null; ) {
        if (l.return === null || _d(l.return)) return null;
        l = l.return;
      }
      for (l.sibling.return = l.return, l = l.sibling; l.tag !== 5 && l.tag !== 6 && l.tag !== 18; ) {
        if (l.tag === 27 && Je(l.type) || l.flags & 2 || l.child === null || l.tag === 4) continue l;
        l.child.return = l, l = l.child;
      }
      if (!(l.flags & 2)) return l.stateNode;
    }
  }
  function jf(l, t, e, a) {
    var n = l.tag;
    if (n === 5 || n === 6)
      n = l.stateNode, t ? (e.nodeType === 9 ? e.body : e.nodeName === "HTML" ? e.ownerDocument.body : e).insertBefore(n, t) : (t = e.nodeType === 9 ? e.body : e.nodeName === "HTML" ? e.ownerDocument.body : e, t.appendChild(n), e = e._reactRootContainer, e != null || t.onclick !== null || (t.onclick = Ft)), vi(l, a), ml = !0;
    else if (n !== 4 && (n === 27 && (vi(l, a), a = null, Je(l.type) && (e = l.stateNode, t = null)), l = l.child, l !== null))
      for (jf(
        l,
        t,
        e,
        a
      ), l = l.sibling; l !== null; )
        jf(
          l,
          t,
          e,
          a
        ), l = l.sibling;
  }
  function hi(l, t, e, a) {
    var n = l.tag;
    if (n === 5 || n === 6)
      n = l.stateNode, t ? e.insertBefore(n, t) : e.appendChild(n), vi(l, a), ml = !0;
    else if (n !== 4 && (n === 27 && (vi(l, a), a = null, Je(l.type) && (e = l.stateNode)), l = l.child, l !== null))
      for (hi(
        l,
        t,
        e,
        a
      ), l = l.sibling; l !== null; )
        hi(
          l,
          t,
          e,
          a
        ), l = l.sibling;
  }
  function zd(l) {
    var t = l.stateNode, e = l.memoizedProps;
    try {
      for (var a = l.type, n = t.attributes; n.length; )
        t.removeAttributeNode(n[0]);
      ut(t, a, e), t[lt] = l, t[mt] = e;
    } catch (u) {
      Tl(l, l.return, u);
    }
  }
  var yi = !1, xt = null;
  function Od(l) {
    (l.tag === 30 || (l.subtreeFlags & 33554432) !== 0) && (yi = !0);
  }
  var le = null;
  function xd() {
    var l = le;
    return le = null, l;
  }
  var ht = 0;
  function $a(l, t, e, a, n) {
    return ht = 0, Ad(
      l.child,
      t,
      e,
      a,
      n
    );
  }
  function Ad(l, t, e, a, n) {
    for (var u = !1; l !== null; ) {
      if (l.tag === 5) {
        var i = l.stateNode;
        if (a !== null) {
          var c = ds(i);
          a.push(c), c.view && (u = !0);
        } else
          u || ds(i).view && (u = !0);
        yi = !0, xm(
          i,
          ht === 0 ? t : t + "_" + ht,
          e
        ), ht++;
      } else (l.tag !== 22 || l.memoizedState === null) && (l.tag === 30 && n || Ad(
        l.child,
        t,
        e,
        a,
        n
      ) && (u = !0));
      l = l.sibling;
    }
    return u;
  }
  function te(l, t) {
    for (; l !== null; )
      l.tag === 5 ? Am(l.stateNode, l.memoizedProps) : (l.tag !== 22 || l.memoizedState === null) && (l.tag === 30 && t || te(
        l.child,
        t
      )), l = l.sibling;
  }
  function gi(l) {
    if ((l.subtreeFlags & 18874368) !== 0)
      for (l = l.child; l !== null; ) {
        if ((l.tag !== 22 || l.memoizedState === null) && (gi(l), l.tag === 30 && (l.flags & 18874368) !== 0 && l.stateNode.paired)) {
          var t = l.memoizedProps;
          if (t.name == null || t.name === "auto")
            throw Error(d(544));
          var e = t.name;
          t = de(t.default, t.share), t !== "none" && ($a(
            l,
            e,
            t,
            null,
            !1
          ) || te(l.child, !1));
        }
        l = l.sibling;
      }
  }
  function Cf(l, t) {
    if (l.tag === 30) {
      var e = l.stateNode, a = l.memoizedProps, n = re(a, e), u = de(
        a.default,
        e.paired ? a.share : a.enter
      );
      u !== "none" ? $a(l, n, u, null, !1) ? (gi(l), e.paired || t || en(l, a.onEnter)) : te(l.child, !1) : gi(l);
    } else if ((l.subtreeFlags & 33554432) !== 0)
      for (l = l.child; l !== null; )
        Cf(l, t), l = l.sibling;
    else gi(l);
  }
  function Df(l) {
    if (xt !== null && xt.size !== 0) {
      var t = xt;
      if ((l.subtreeFlags & 18874368) !== 0)
        for (l = l.child; l !== null; ) {
          if (l.tag !== 22 || l.memoizedState === null) {
            if (l.tag === 30 && (l.flags & 18874368) !== 0) {
              var e = l.memoizedProps, a = e.name;
              if (a != null && a !== "auto") {
                var n = t.get(a);
                if (n !== void 0) {
                  var u = de(
                    e.default,
                    e.share
                  );
                  if (u !== "none" && ($a(
                    l,
                    a,
                    u,
                    null,
                    !1
                  ) ? (u = l.stateNode, n.paired = u, u.paired = n, en(l, e.onShare)) : te(l.child, !1)), t.delete(a), t.size === 0) break;
                }
              }
            }
            Df(l);
          }
          l = l.sibling;
        }
    }
  }
  function Rf(l) {
    if (l.tag === 30) {
      var t = l.memoizedProps, e = re(t, l.stateNode), a = xt !== null ? xt.get(e) : void 0, n = de(
        t.default,
        a !== void 0 ? t.share : t.exit
      );
      n !== "none" && ($a(l, e, n, null, !1) ? a !== void 0 ? (n = l.stateNode, a.paired = n, n.paired = a, xt.delete(e), en(l, t.onShare)) : en(l, t.onExit) : te(l.child, !1)), xt !== null && Df(l);
    } else if ((l.subtreeFlags & 33554432) !== 0)
      for (l = l.child; l !== null; )
        Rf(l), l = l.sibling;
    else
      xt !== null && Df(l);
  }
  function jd(l) {
    for (l = l.child; l !== null; ) {
      if (l.tag === 30) {
        var t = l.memoizedProps, e = re(t, l.stateNode);
        t = de(t.default, t.update), l.flags &= -5, t !== "none" && $a(
          l,
          e,
          t,
          l.memoizedState = [],
          !1
        );
      } else
        (l.subtreeFlags & 33554432) !== 0 && jd(l);
      l = l.sibling;
    }
  }
  function Mf(l) {
    if ((l.subtreeFlags & 18874368) !== 0)
      for (l = l.child; l !== null; ) {
        if (l.tag !== 22 || l.memoizedState === null) {
          if (l.tag === 30 && (l.flags & 18874368) !== 0) {
            var t = l.stateNode;
            t.paired !== null && (t.paired = null, te(l.child, !1));
          }
          Mf(l);
        }
        l = l.sibling;
      }
  }
  function Si(l) {
    if (l.tag === 30)
      l.stateNode.paired = null, te(l.child, !1), Mf(l);
    else if ((l.subtreeFlags & 33554432) !== 0)
      for (l = l.child; l !== null; )
        Si(l), l = l.sibling;
    else Mf(l);
  }
  function Cd(l) {
    for (l = l.child; l !== null; )
      l.tag === 30 ? te(l.child, !1) : (l.subtreeFlags & 33554432) !== 0 && Cd(l), l = l.sibling;
  }
  function Uf(l, t, e, a, n, u, i) {
    for (var c = !1; t !== null; ) {
      if (t.tag === 5) {
        var s = t.stateNode;
        if (u !== null && ht < u.length) {
          var y = u[ht], p = ds(s);
          (y.view || p.view) && (c = !0);
          var E;
          if (E = (l.flags & 4) === 0)
            if (p.clip) E = !0;
            else {
              E = y.rect;
              var v = p.rect;
              E = E.y !== v.y || E.x !== v.x || E.height !== v.height || E.width !== v.width;
            }
          E && (l.flags |= 4), p.abs ? p = !y.abs : (y = y.rect, p = p.rect, p = y.height !== p.height || y.width !== p.width), p && (l.flags |= 32);
        } else l.flags |= 32;
        (l.flags & 4) !== 0 && xm(
          s,
          ht === 0 ? e : e + "_" + ht,
          n
        ), c && (l.flags & 4) !== 0 || (le === null && (le = []), le.push(
          s,
          ht === 0 ? a : a + "_" + ht,
          t.memoizedProps
        )), ht++;
      } else (t.tag !== 22 || t.memoizedState === null) && (t.tag === 30 && i ? l.flags |= t.flags & 32 : Uf(
        l,
        t.child,
        e,
        a,
        n,
        u,
        i
      ) && (c = !0));
      t = t.sibling;
    }
    return c;
  }
  function Dd(l, t) {
    for (l = l.child; l !== null; ) {
      if (l.tag === 30) {
        var e = l.memoizedProps, a = l.stateNode, n = re(e, a), u = de(e.default, e.update), i;
        i = l.memoizedState, l.memoizedState = null, a = l;
        var c = l.child;
        ht = 0, n = Uf(
          a,
          c,
          n,
          n,
          u,
          i,
          !1
        ), (l.flags & 4) !== 0 && n && en(l, e.onUpdate);
      } else
        (l.subtreeFlags & 33554432) !== 0 && Dd(l);
      l = l.sibling;
    }
  }
  var Fl = !1, gl = !1, ee = !1, Hf = !1, Rd = typeof WeakSet == "function" ? WeakSet : Set, Wl = null, ae = !1, Wn = !1, bi = !1, qf = !1;
  function a0(l, t, e) {
    if (l = l.containerInfo, cs = mn, l = qo(l), Tc(l)) {
      if ("selectionStart" in l)
        var a = {
          start: l.selectionStart,
          end: l.selectionEnd
        };
      else
        l: {
          a = (a = l.ownerDocument) && a.defaultView || window;
          var n = a.getSelection && a.getSelection();
          if (n && n.rangeCount !== 0) {
            a = n.anchorNode;
            var u = n.anchorOffset, i = n.focusNode;
            n = n.focusOffset;
            try {
              a.nodeType, i.nodeType;
            } catch {
              a = null;
              break l;
            }
            var c = 0, s = -1, y = -1, p = 0, E = 0, v = l, b = null;
            t: for (; ; ) {
              for (var j; v !== a || u !== 0 && v.nodeType !== 3 || (s = c + u), v !== i || n !== 0 && v.nodeType !== 3 || (y = c + n), v.nodeType === 3 && (c += v.nodeValue.length), (j = v.firstChild) !== null; )
                b = v, v = j;
              for (; ; ) {
                if (v === l) break t;
                if (b === a && ++p === u && (s = c), b === i && ++E === n && (y = c), (j = v.nextSibling) !== null) break;
                v = b, b = v.parentNode;
              }
              v = j;
            }
            a = s === -1 || y === -1 ? null : { start: s, end: y };
          } else a = null;
        }
      a = a || { start: 0, end: 0 };
    } else a = null;
    for (fs = { focusedElem: l, selectionRange: a }, mn = !1, e = (e & 335544064) === e, Wl = t, t = e ? 9270 : 1024; Wl !== null; ) {
      if (l = Wl, e && (a = l.deletions, a !== null))
        for (u = 0; u < a.length; u++)
          e && Rf(a[u]);
      if (l.alternate === null && (l.flags & 2) !== 0)
        e && Od(l), pi(e);
      else {
        if (l.tag === 22) {
          if (a = l.alternate, l.memoizedState !== null) {
            a !== null && a.memoizedState === null && e && Rf(a), pi(e);
            continue;
          } else if (a !== null && a.memoizedState !== null) {
            e && Od(l), pi(e);
            continue;
          }
        }
        a = l.child, (l.subtreeFlags & t) !== 0 && a !== null ? (a.return = l, Wl = a) : (e && jd(l), pi(e));
      }
    }
    xt = null;
  }
  function pi(l) {
    for (; Wl !== null; ) {
      var t = Wl, e = l, a = t.alternate, n = t.flags;
      switch (t.tag) {
        case 0:
        case 11:
        case 15:
          break;
        case 1:
          if ((n & 1024) !== 0 && a !== null) {
            e = void 0, n = a.memoizedProps, a = a.memoizedState;
            var u = t.stateNode;
            try {
              var i = ga(
                t.type,
                n
              );
              e = u.getSnapshotBeforeUpdate(
                i,
                a
              ), u.__reactInternalSnapshotBeforeUpdate = e;
            } catch (c) {
              Tl(t, t.return, c);
            }
          }
          break;
        case 3:
          if ((n & 1024) !== 0) {
            if (a = t.stateNode.containerInfo, e = a.nodeType, e === 9)
              hs(a);
            else if (e === 1)
              switch (a.nodeName) {
                case "HEAD":
                case "HTML":
                case "BODY":
                  hs(a);
                  break;
                default:
                  a.textContent = "";
              }
          }
          break;
        case 5:
        case 26:
        case 27:
        case 6:
        case 4:
        case 17:
          break;
        case 30:
          e && a !== null && (e = re(
            a.memoizedProps,
            a.stateNode
          ), n = t.memoizedProps, n = de(n.default, n.update), n !== "none" && $a(
            a,
            e,
            n,
            a.memoizedState = [],
            !0
          ));
          break;
        default:
          if ((n & 1024) !== 0) throw Error(d(163));
      }
      if (a = t.sibling, a !== null) {
        a.return = t.return, Wl = a;
        break;
      }
      Wl = t.return;
    }
  }
  function Md(l, t, e) {
    var a = e.flags;
    switch (e.tag) {
      case 0:
      case 11:
      case 15:
        ne(l, e), a & 4 && kn(5, e);
        break;
      case 1:
        if (ne(l, e), a & 4)
          if (l = e.stateNode, t === null)
            try {
              l.componentDidMount();
            } catch (i) {
              Tl(e, e.return, i);
            }
          else {
            var n = ga(
              e.type,
              t.memoizedProps
            );
            t = t.memoizedState;
            try {
              l.componentDidUpdate(
                n,
                t,
                l.__reactInternalSnapshotBeforeUpdate
              );
            } catch (i) {
              Tl(
                e,
                e.return,
                i
              );
            }
          }
        a & 64 && Td(e), a & 512 && Pt(e, e.return);
        break;
      case 3:
        if (ne(l, e), a & 64 && (l = e.updateQueue, l !== null)) {
          if (t = null, e.child !== null)
            switch (e.child.tag) {
              case 27:
              case 5:
                t = e.child.stateNode;
                break;
              case 1:
                t = e.child.stateNode;
            }
          try {
            or(l, t);
          } catch (i) {
            Tl(e, e.return, i);
          }
        }
        break;
      case 27:
        t === null && a & 4 && zd(e);
      case 26:
      case 5:
        ne(l, e), t === null && a & 4 && Of(e), a & 512 && Pt(e, e.return);
        break;
      case 12:
        ne(l, e);
        break;
      case 31:
        ne(l, e), a & 4 && Bd(l, e);
        break;
      case 13:
        ne(l, e), a & 4 && Yd(l, e), a & 64 && (l = e.memoizedState, l !== null && (l = l.dehydrated, l !== null && (e = h0.bind(
          null,
          e
        ), F0(l, e))));
        break;
      case 22:
        if (a = e.memoizedState !== null || Fl, !a) {
          var u = t !== null && t.memoizedState !== null || gl;
          t = Fl, n = gl, Fl = a, (gl = u) && !n ? (a = 2, (e.subtreeFlags & 8772) !== 0 && (a |= 1), Lt(
            l,
            e,
            a
          )) : ne(l, e), Fl = t, gl = n;
        }
        break;
      case 30:
        ne(l, e), a & 512 && Pt(e, e.return);
        break;
      case 7:
        a & 512 && Pt(e, e.return);
      default:
        ne(l, e);
    }
  }
  function Bf(l, t) {
    for (l = l.child; l !== null; )
      Ud(l, t), l = l.sibling;
  }
  function Ud(l, t) {
    switch (l.tag) {
      case 5:
      case 26:
        try {
          var e = l.stateNode;
          if (t) {
            var a = e.style;
            typeof a.setProperty == "function" ? a.setProperty("display", "none", "important") : a.display = "none";
          } else {
            var n = l.stateNode, u = l.memoizedProps.style, i = u != null && u.hasOwnProperty("display") ? u.display : null;
            n.style.display = i == null || typeof i == "boolean" ? "" : ("" + i).trim();
          }
        } catch (s) {
          Tl(l, l.return, s);
        }
        Yf(l, t);
        break;
      case 6:
        try {
          l.stateNode.nodeValue = t ? "" : l.memoizedProps, ml = !0;
        } catch (s) {
          Tl(l, l.return, s);
        }
        break;
      case 18:
        try {
          var c = l.stateNode;
          t ? Om(c, !0) : Om(l.stateNode, !1);
        } catch (s) {
          Tl(l, l.return, s);
        }
        break;
      case 22:
      case 23:
        l.memoizedState === null && Bf(l, t);
        break;
      default:
        Bf(l, t);
    }
  }
  function Yf(l, t) {
    if (l.subtreeFlags & 67108864)
      for (l = l.child; l !== null; ) {
        l: {
          var e = l, a = t;
          switch (e.tag) {
            case 4:
              Ud(e, a);
              break l;
            case 22:
              e.memoizedState === null && Yf(e, a);
              break l;
            default:
              Yf(e, a);
          }
        }
        l = l.sibling;
      }
  }
  function Hd(l) {
    var t = l.alternate;
    t !== null && (l.alternate = null, Hd(t)), l.child = null, l.deletions = null, l.sibling = null, l.tag === 5 && (t = l.stateNode, t !== null && zu(t)), l.stateNode = null, l.return = null, l.dependencies = null, l.memoizedProps = null, l.memoizedState = null, l.pendingProps = null, l.stateNode = null, l.updateQueue = null;
  }
  var Dl = null, yt = !1;
  function Vt(l, t, e) {
    for (e = e.child; e !== null; )
      qd(l, t, e), e = e.sibling;
  }
  function qd(l, t, e) {
    if (Et && typeof Et.onCommitFiberUnmount == "function")
      try {
        Et.onCommitFiberUnmount(pn, e);
      } catch {
      }
    switch (e.tag) {
      case 26:
        gl || nt(e, t), Vt(
          l,
          t,
          e
        ), e.memoizedState ? e.memoizedState.count-- : e.stateNode && !gl && (e = e.stateNode, e.parentNode.removeChild(e));
        break;
      case 27:
        gl || nt(e, t), Fn(e);
        var a = Dl, n = yt;
        Je(e.type) && (Dl = e.stateNode, yt = !1), Vt(
          l,
          t,
          e
        ), wm(
          e.stateNode,
          e.type,
          e.memoizedProps
        ), Dl = a, yt = n;
        break;
      case 5:
        gl || nt(e, t), Fn(e);
      case 6:
        if (e.tag === 6 && Fn(e), a = Dl, n = yt, Dl = null, Vt(
          l,
          t,
          e
        ), Dl = a, yt = n, Dl !== null)
          if (yt)
            try {
              (Dl.nodeType === 9 ? Dl.body : Dl.nodeName === "HTML" ? Dl.ownerDocument.body : Dl).removeChild(e.stateNode), ml = !0;
            } catch (u) {
              Tl(
                e,
                t,
                u
              );
            }
          else
            try {
              Dl.removeChild(e.stateNode), ml = !0;
            } catch (u) {
              Tl(
                e,
                t,
                u
              );
            }
        break;
      case 18:
        Dl !== null && (yt ? (l = Dl, zm(
          l.nodeType === 9 ? l.body : l.nodeName === "HTML" ? l.ownerDocument.body : l,
          e.stateNode
        ), vn(l)) : zm(Dl, e.stateNode));
        break;
      case 4:
        a = Dl, n = yt, Dl = e.stateNode.containerInfo, yt = !0, Vt(
          l,
          t,
          e
        ), Dl = a, yt = n;
        break;
      case 0:
      case 11:
      case 14:
      case 15:
        we(2, e, t), gl || we(4, e, t), Vt(
          l,
          t,
          e
        );
        break;
      case 1:
        gl || (nt(e, t), a = e.stateNode, typeof a.componentWillUnmount == "function" && Ed(
          e,
          t,
          a
        )), Vt(
          l,
          t,
          e
        );
        break;
      case 21:
        Vt(
          l,
          t,
          e
        );
        break;
      case 22:
        gl = (a = gl) || e.memoizedState !== null, Vt(
          l,
          t,
          e
        ), gl = a;
        break;
      case 30:
        nt(e, t), Vt(
          l,
          t,
          e
        );
        break;
      case 7:
        gl || nt(e, t), Vt(
          l,
          t,
          e
        );
        break;
      default:
        Vt(
          l,
          t,
          e
        );
    }
  }
  function Bd(l, t) {
    if (t.memoizedState === null && (l = t.alternate, l !== null && (l = l.memoizedState, l !== null))) {
      l = l.dehydrated;
      try {
        vn(l);
      } catch (e) {
        Tl(t, t.return, e);
      }
    }
  }
  function Yd(l, t) {
    if (t.memoizedState === null && (l = t.alternate, l !== null && (l = l.memoizedState, l !== null && (l = l.dehydrated, l !== null))))
      try {
        vn(l);
      } catch (e) {
        Tl(t, t.return, e);
      }
  }
  function n0(l) {
    switch (l.tag) {
      case 31:
      case 13:
      case 19:
        var t = l.stateNode;
        return t === null && (t = l.stateNode = new Rd()), t;
      case 22:
        return l = l.stateNode, t = l._retryCache, t === null && (t = l._retryCache = new Rd()), t;
      default:
        throw Error(d(435, l.tag));
    }
  }
  function Ti(l, t) {
    var e = n0(l);
    t.forEach(function(a) {
      if (!e.has(a)) {
        e.add(a);
        var n = y0.bind(null, l, a);
        a.then(n, n);
      }
    });
  }
  function rt(l, t, e) {
    var a = t.deletions;
    if (a !== null)
      for (var n = 0; n < a.length; n++) {
        var u = a[n], i = l, c = t, s = c;
        l: for (; s !== null; ) {
          switch (s.tag) {
            case 27:
              if (Je(s.type)) {
                Dl = s.stateNode, yt = !1;
                break l;
              }
              break;
            case 5:
              Dl = s.stateNode, yt = !1;
              break l;
            case 3:
            case 4:
              Dl = s.stateNode.containerInfo, yt = !0;
              break l;
          }
          s = s.return;
        }
        if (Dl === null) throw Error(d(160));
        qd(i, c, u), Dl = null, yt = !1, i = u.alternate, i !== null && (i.return = null), u.return = null;
      }
    if (t.subtreeFlags & 13886)
      for (t = t.child; t !== null; )
        Gd(t, l, e), t = t.sibling;
  }
  var Zt = null;
  function Gd(l, t, e) {
    var a = l.alternate, n = l.flags;
    switch (l.tag) {
      case 0:
      case 11:
      case 14:
      case 15:
        if (n & 4 && (a = l.updateQueue, a = a !== null ? a.events : null, a !== null))
          for (var u = 0; u < a.length; u++) {
            var i = a[u];
            i.ref.impl = i.nextImpl;
          }
        rt(t, l, e), dt(l), n & 4 && (we(3, l, l.return), kn(3, l), we(5, l, l.return));
        break;
      case 1:
        rt(t, l, e), dt(l), n & 512 && (gl || a === null || nt(a, a.return)), n & 64 && Fl && (l = l.updateQueue, l !== null && (t = l.callbacks, t !== null && (e = l.shared.hiddenCallbacks, l.shared.hiddenCallbacks = e === null ? t : e.concat(t))));
        break;
      case 26:
        if (u = Zt, rt(t, l, e), dt(l), n & 512 && (gl || a === null || nt(a, a.return)), n & 4)
          if (n = a !== null ? a.memoizedState : null, e = l.memoizedState, a === null)
            if (e === null)
              if (l.stateNode === null)
                if (Fl)
                  l.stateNode = Em(
                    l.type,
                    l.memoizedProps,
                    t.containerInfo,
                    l
                  );
                else {
                  l: {
                    t = l.type, e = l.memoizedProps, n = u.ownerDocument || u;
                    t: switch (t) {
                      case "title":
                        a = n.getElementsByTagName("title")[0], (!a || a[Nn] || a[lt] || a.namespaceURI === "http://www.w3.org/2000/svg" || a.hasAttribute("itemprop")) && (a = n.createElement(t), n.head.insertBefore(
                          a,
                          n.querySelector("head > title")
                        )), ut(a, t, e), a[lt] = l, $l(a), t = a;
                        break l;
                      case "link":
                        if (u = Km(
                          "link",
                          "href",
                          n
                        ).get(t + (e.href || ""))) {
                          for (i = 0; i < u.length; i++)
                            if (a = u[i], a.getAttribute("href") === (e.href == null || e.href === "" ? null : e.href) && a.getAttribute("rel") === (e.rel == null ? null : e.rel) && a.getAttribute("title") === (e.title == null ? null : e.title) && a.getAttribute("crossorigin") === (e.crossOrigin == null ? null : e.crossOrigin)) {
                              u.splice(i, 1);
                              break t;
                            }
                        }
                        a = n.createElement(t), ut(a, t, e), n.head.appendChild(a);
                        break;
                      case "meta":
                        if (u = Km(
                          "meta",
                          "content",
                          n
                        ).get(t + (e.content || ""))) {
                          for (i = 0; i < u.length; i++)
                            if (a = u[i], a.getAttribute("content") === (e.content == null ? null : "" + e.content) && a.getAttribute("name") === (e.name == null ? null : e.name) && a.getAttribute("property") === (e.property == null ? null : e.property) && a.getAttribute("http-equiv") === (e.httpEquiv == null ? null : e.httpEquiv) && a.getAttribute("charset") === (e.charSet == null ? null : e.charSet)) {
                              u.splice(i, 1);
                              break t;
                            }
                        }
                        a = n.createElement(t), ut(a, t, e), n.head.appendChild(a);
                        break;
                      default:
                        throw Error(d(468, t));
                    }
                    a[lt] = l, $l(a), t = a;
                  }
                  l.stateNode = t;
                }
              else
                Fl || Es(u, l.type, l.stateNode);
            else
              l.stateNode = Lm(
                u,
                e,
                l.memoizedProps
              );
          else
            n !== e ? (n === null ? (t = a.stateNode, t === null || gl || t.parentNode.removeChild(t)) : n.count--, e === null ? Fl || Es(u, l.type, l.stateNode) : Lm(u, e, l.memoizedProps)) : e === null && l.stateNode !== null && xf(
              l,
              l.memoizedProps,
              a.memoizedProps
            );
        break;
      case 27:
        rt(t, l, e), dt(l), n & 512 && (gl || a === null || nt(a, a.return)), a !== null && n & 4 && xf(
          l,
          l.memoizedProps,
          a.memoizedProps
        );
        break;
      case 5:
        if (u = ee, ee = !1, rt(t, l, e), ee = u, dt(l), n & 512 && (gl || a === null || nt(a, a.return)), l.flags & 32) {
          t = l.stateNode;
          try {
            Ca(t, ""), ml = !0;
          } catch (p) {
            Tl(l, l.return, p);
          }
        }
        n & 4 && l.stateNode != null && (t = l.memoizedProps, xf(
          l,
          t,
          a !== null ? a.memoizedProps : t
        )), n & 1024 && (Hf = !0);
        break;
      case 6:
        if (rt(t, l, e), dt(l), n & 4) {
          if (l.stateNode === null)
            throw Error(d(162));
          t = l.memoizedProps, e = l.stateNode;
          try {
            e.nodeValue = t, ml = !0;
          } catch (p) {
            Tl(l, l.return, p);
          }
        }
        break;
      case 3:
        if (ml = !1, qi = null, u = Zt, Zt = iu(t.containerInfo), rt(t, l, e), Zt = u, dt(l), n & 4 && a !== null && a.memoizedState.isDehydrated)
          try {
            vn(t.containerInfo);
          } catch (p) {
            Tl(l, l.return, p);
          }
        Hf && (Hf = !1, wd(l)), ml = !1;
        break;
      case 4:
        n = ee, ee = Fl, a = uo(), u = Zt, Zt = iu(
          l.stateNode.containerInfo
        ), rt(t, l, e), dt(l), Zt = u, ml && Wn && (bi = !0), ml = a, ee = n;
        break;
      case 12:
        rt(t, l, e), dt(l);
        break;
      case 31:
        rt(t, l, e), dt(l), n & 4 && (t = l.updateQueue, t !== null && (l.updateQueue = null, Ti(l, t)));
        break;
      case 13:
        rt(t, l, e), dt(l), l.child.flags & 8192 && l.memoizedState !== null != (a !== null && a.memoizedState !== null) && (_i = Tt()), n & 4 && (t = l.updateQueue, t !== null && (l.updateQueue = null, Ti(l, t)));
        break;
      case 22:
        u = l.memoizedState !== null, i = a !== null && a.memoizedState !== null;
        var c = Fl, s = gl, y = ee;
        Fl = c || u, ee = y || u, gl = s || i, rt(t, l, e), gl = s, ee = y, Fl = c, dt(l), n & 8192 && (t = l.stateNode, t._visibility = u ? t._visibility & -2 : t._visibility | 1, !u || a === null || i || Fl || gl || (t = i || gl, e = Fl, a = gl, Fl = u || Fl, gl = t, Xe(l, 2), Fl = e, gl = a), !u && ee || Bf(l, u)), n & 4 && (t = l.updateQueue, t !== null && (e = t.retryQueue, e !== null && (t.retryQueue = null, Ti(l, e))));
        break;
      case 19:
        rt(t, l, e), dt(l), n & 4 && (t = l.updateQueue, t !== null && (l.updateQueue = null, Ti(l, t)));
        break;
      case 30:
        n & 512 && (gl || a === null || nt(a, a.return)), n = uo(), u = Wn, i = (e & 335544064) === e, c = l.memoizedProps, Wn = i && de(
          c.default,
          c.update
        ) !== "none", rt(t, l, e), dt(l), i && a !== null && ml && (l.flags |= 4), Wn = u, ml = n;
        break;
      case 21:
        break;
      case 7:
        n & 512 && (gl || a === null || nt(a, a.return)), a && a.stateNode !== null && (a.stateNode._fragmentFiber = l);
      default:
        rt(t, l, e), dt(l);
    }
  }
  function dt(l) {
    var t = l.flags;
    if (t & 2) {
      try {
        for (var e, a = l.return; a !== null; ) {
          if (_d(a)) {
            e = a;
            break;
          }
          a = a.return;
        }
        a = null;
        for (var n = l.return; n !== null; ) {
          if (zf(n)) {
            var u = n.stateNode;
            a === null ? a = [u] : a.push(u);
          }
          if (_f(n)) break;
          n = n.return;
        }
        var i = a;
        if (e == null) throw Error(d(160));
        switch (e.tag) {
          case 27:
            var c = e.stateNode, s = Af(l);
            hi(
              l,
              s,
              c,
              i
            );
            break;
          case 5:
            var y = e.stateNode;
            e.flags & 32 && (Ca(y, ""), e.flags &= -33);
            var p = Af(l);
            hi(
              l,
              p,
              y,
              i
            );
            break;
          case 3:
          case 4:
            var E = e.stateNode.containerInfo, v = Af(l);
            jf(
              l,
              v,
              E,
              i
            );
            break;
          default:
            throw Error(d(161));
        }
      } catch (b) {
        Tl(l, l.return, b);
      }
      l.flags &= -3;
    }
    t & 4096 && (l.flags &= -4097);
  }
  function wd(l) {
    if (l.subtreeFlags & 1024)
      for (l = l.child; l !== null; ) {
        var t = l;
        wd(t), t.tag === 5 && t.flags & 1024 && (t = t.stateNode, mn = !0, t.reset(), mn = !1), l = l.sibling;
      }
  }
  function ka(l, t) {
    if (t.subtreeFlags & 9270)
      for (t = t.child; t !== null; )
        Xd(t, l), t = t.sibling;
    else Dd(t);
  }
  function Xd(l, t) {
    var e = l.alternate;
    if (e === null) Cf(l, !1);
    else
      switch (l.tag) {
        case 3:
          if (qf = ae = !1, xd(), ka(t, l), !ae && !bi) {
            if (l = le, l !== null)
              for (var a = 0; a < l.length; a += 3) {
                e = l[a];
                var n = l[a + 1];
                Am(e, l[a + 2]), e = e.ownerDocument.documentElement, e !== null && e.animate(
                  { opacity: [0, 0], pointerEvents: ["none", "none"] },
                  {
                    duration: 0,
                    fill: "forwards",
                    pseudoElement: "::view-transition-group(" + n + ")"
                  }
                );
              }
            l = t.containerInfo, l = l.nodeType === 9 ? l.documentElement : l.ownerDocument.documentElement, l !== null && l.style.viewTransitionName === "" && (l.style.viewTransitionName = "none", l.animate(
              { opacity: [0, 0], pointerEvents: ["none", "none"] },
              {
                duration: 0,
                fill: "forwards",
                pseudoElement: "::view-transition-group(root)"
              }
            ), l.animate(
              { width: [0, 0], height: [0, 0] },
              {
                duration: 0,
                fill: "forwards",
                pseudoElement: "::view-transition"
              }
            )), qf = !0;
          }
          le = null;
          break;
        case 5:
          ka(t, l);
          break;
        case 4:
          a = ae, ae = !1, ka(t, l), ae && (bi = !0), ae = a;
          break;
        case 22:
          l.memoizedState === null && (e.memoizedState !== null ? Cf(l, !1) : ka(t, l));
          break;
        case 30:
          a = ae, n = xd(), ae = !1, ka(t, l), ae && (l.flags |= 4);
          var u = l.memoizedProps, i = l.stateNode;
          t = re(u, i), i = re(e.memoizedProps, i);
          var c = de(u.default, u.update);
          c === "none" ? t = !1 : (u = e.memoizedState, e.memoizedState = null, e = l.child, ht = 0, t = Uf(
            l,
            e,
            t,
            i,
            c,
            u,
            !0
          ), ht !== (u === null ? 0 : u.length) && (l.flags |= 32)), (l.flags & 4) !== 0 && t ? (en(
            l,
            l.memoizedProps.onUpdate
          ), le = n) : n !== null && (n.push.apply(n, le), le = n), ae = (l.flags & 32) !== 0 ? !0 : a;
          break;
        default:
          ka(t, l);
      }
  }
  function ne(l, t) {
    if (t.subtreeFlags & 8772)
      for (t = t.child; t !== null; )
        Md(l, t.alternate, t), t = t.sibling;
  }
  function Xe(l, t) {
    for (l = l.child; l !== null; ) {
      var e = l, a = t;
      switch (e.tag) {
        case 0:
        case 11:
        case 14:
        case 15:
          we(4, e, e.return), Xe(
            e,
            a
          );
          break;
        case 1:
          nt(e, e.return);
          var n = e.stateNode;
          typeof n.componentWillUnmount == "function" && Ed(
            e,
            e.return,
            n
          ), Xe(
            e,
            a
          );
          break;
        case 27:
          (a & 2) !== 0 && wm(
            e.stateNode,
            e.type,
            e.memoizedProps
          );
        case 5:
          nt(e, e.return), e.tag !== 5 && e.tag !== 27 || Fn(e), Xe(
            e,
            a
          );
          break;
        case 6:
          Fn(e);
          break;
        case 26:
          nt(e, e.return), n = e.stateNode, e.memoizedState !== null || n === null || gl || n.parentNode.removeChild(n), Xe(
            e,
            a
          );
          break;
        case 22:
          e.memoizedState === null && Xe(
            e,
            a
          );
          break;
        case 30:
          nt(e, e.return), Xe(
            e,
            a
          );
          break;
        case 7:
          nt(e, e.return);
        default:
          Xe(
            e,
            a
          );
      }
      l = l.sibling;
    }
  }
  function Lt(l, t, e) {
    for (e = (t.subtreeFlags & 8772) !== 0 ? e : e & -2, t = t.child; t !== null; ) {
      var a = t.alternate, n = l, u = t, i = u.flags, c = (e & 1) !== 0;
      switch (u.tag) {
        case 0:
        case 11:
        case 15:
          Lt(
            n,
            u,
            e
          ), kn(4, u);
          break;
        case 1:
          if (Lt(
            n,
            u,
            e
          ), a = u, n = a.stateNode, typeof n.componentDidMount == "function")
            try {
              n.componentDidMount();
            } catch (p) {
              Tl(a, a.return, p);
            }
          if (a = u, n = a.updateQueue, n !== null) {
            var s = a.stateNode;
            try {
              var y = n.shared.hiddenCallbacks;
              if (y !== null)
                for (n.shared.hiddenCallbacks = null, n = 0; n < y.length; n++)
                  sr(y[n], s);
            } catch (p) {
              Tl(a, a.return, p);
            }
          }
          c && i & 64 && Td(u), Pt(u, u.return);
          break;
        case 27:
          (e & 2) !== 0 && zd(u);
        case 5:
          u.tag !== 5 && u.tag !== 27 || Nd(u), Lt(
            n,
            u,
            e
          ), c && a === null && i & 4 && Of(u), Pt(u, u.return);
          break;
        case 6:
          Nd(u);
          break;
        case 26:
          s = u.stateNode, u.memoizedState !== null || s === null || Fl || Es(
            iu(s.ownerDocument),
            u.type,
            s
          ), Lt(
            n,
            u,
            e
          ), c && a === null && i & 4 && Of(u), Pt(u, u.return);
          break;
        case 12:
          Lt(
            n,
            u,
            e
          );
          break;
        case 31:
          Lt(
            n,
            u,
            e
          ), c && i & 4 && Bd(n, u);
          break;
        case 13:
          Lt(
            n,
            u,
            e
          ), c && i & 4 && Yd(n, u);
          break;
        case 22:
          u.memoizedState === null && Lt(
            n,
            u,
            e
          ), Pt(u, u.return);
          break;
        case 30:
          Lt(
            n,
            u,
            e
          ), Pt(u, u.return);
          break;
        case 7:
          Pt(u, u.return);
        default:
          Lt(
            n,
            u,
            e
          );
      }
      t = t.sibling;
    }
  }
  function Gf(l, t) {
    var e = null;
    l !== null && l.memoizedState !== null && l.memoizedState.cachePool !== null && (e = l.memoizedState.cachePool.pool), l = null, t.memoizedState !== null && t.memoizedState.cachePool !== null && (l = t.memoizedState.cachePool.pool), l !== e && (l != null && l.refCount++, e != null && qn(e));
  }
  function wf(l, t) {
    l = null, t.alternate !== null && (l = t.alternate.memoizedState.cache), t = t.memoizedState.cache, t !== l && (t.refCount++, l != null && qn(l));
  }
  function Yt(l, t, e, a) {
    var n = (e & 335544064) === e;
    if (t.subtreeFlags & (n ? 10262 : 10256))
      for (t = t.child; t !== null; )
        Qd(
          l,
          t,
          e,
          a
        ), t = t.sibling;
    else n && Cd(t);
  }
  function Qd(l, t, e, a) {
    var n = (e & 335544064) === e;
    n && t.alternate === null && t.return !== null && t.return.alternate !== null && Si(t);
    var u = t.flags;
    switch (t.tag) {
      case 0:
      case 11:
      case 15:
        Yt(
          l,
          t,
          e,
          a
        ), u & 2048 && kn(9, t);
        break;
      case 1:
        Yt(
          l,
          t,
          e,
          a
        );
        break;
      case 3:
        Yt(
          l,
          t,
          e,
          a
        ), n && qf && (l = l.containerInfo, l = l.nodeType === 9 ? l.body : l.nodeName === "HTML" ? l.ownerDocument.body : l, l.style.viewTransitionName === "root" && (l.style.viewTransitionName = ""), l = l.ownerDocument.documentElement, l !== null && l.style.viewTransitionName === "none" && (l.style.viewTransitionName = "")), u & 2048 && (u = null, t.alternate !== null && (u = t.alternate.memoizedState.cache), t = t.memoizedState.cache, t !== u && (t.refCount++, u != null && qn(u)));
        break;
      case 12:
        if (u & 2048) {
          Yt(
            l,
            t,
            e,
            a
          ), u = t.stateNode;
          try {
            var i = t.memoizedProps, c = i.id, s = i.onPostCommit;
            typeof s == "function" && s(
              c,
              t.alternate === null ? "mount" : "update",
              u.passiveEffectDuration,
              -0
            );
          } catch (y) {
            Tl(t, t.return, y);
          }
        } else
          Yt(
            l,
            t,
            e,
            a
          );
        break;
      case 31:
        Yt(
          l,
          t,
          e,
          a
        );
        break;
      case 13:
        Yt(
          l,
          t,
          e,
          a
        );
        break;
      case 23:
        break;
      case 22:
        i = t.stateNode, c = t.alternate, t.memoizedState !== null ? (n && c !== null && c.memoizedState === null && Si(c), i._visibility & 2 ? Yt(
          l,
          t,
          e,
          a
        ) : In(
          l,
          t
        )) : (n && c !== null && c.memoizedState !== null && Si(t), i._visibility & 2 ? Yt(
          l,
          t,
          e,
          a
        ) : (i._visibility |= 2, Fa(
          l,
          t,
          e,
          a,
          (t.subtreeFlags & 10256) !== 0 || !1
        ))), u & 2048 && Gf(c, t);
        break;
      case 24:
        Yt(
          l,
          t,
          e,
          a
        ), u & 2048 && wf(t.alternate, t);
        break;
      case 30:
        n && (u = t.alternate, u !== null && (te(u.child, !0), te(t.child, !0))), Yt(
          l,
          t,
          e,
          a
        );
        break;
      default:
        Yt(
          l,
          t,
          e,
          a
        );
    }
  }
  function Fa(l, t, e, a, n) {
    for (n = n && ((t.subtreeFlags & 10256) !== 0 || !1), t = t.child; t !== null; ) {
      var u = l, i = t, c = e, s = a, y = i.flags;
      switch (i.tag) {
        case 0:
        case 11:
        case 15:
          Fa(
            u,
            i,
            c,
            s,
            n
          ), kn(8, i);
          break;
        case 23:
          break;
        case 22:
          var p = i.stateNode;
          i.memoizedState !== null ? p._visibility & 2 ? Fa(
            u,
            i,
            c,
            s,
            n
          ) : In(
            u,
            i
          ) : (p._visibility |= 2, Fa(
            u,
            i,
            c,
            s,
            n
          )), n && y & 2048 && Gf(
            i.alternate,
            i
          );
          break;
        case 24:
          Fa(
            u,
            i,
            c,
            s,
            n
          ), n && y & 2048 && wf(i.alternate, i);
          break;
        default:
          Fa(
            u,
            i,
            c,
            s,
            n
          );
      }
      t = t.sibling;
    }
  }
  function In(l, t) {
    if (t.subtreeFlags & 10256)
      for (t = t.child; t !== null; ) {
        var e = l, a = t, n = a.flags;
        switch (a.tag) {
          case 22:
            In(e, a), n & 2048 && Gf(
              a.alternate,
              a
            );
            break;
          case 24:
            In(e, a), n & 2048 && wf(a.alternate, a);
            break;
          default:
            In(e, a);
        }
        t = t.sibling;
      }
  }
  var Sa = 8192;
  function ba(l, t, e) {
    if (l.subtreeFlags & Sa)
      for (l = l.child; l !== null; )
        Vd(
          l,
          t,
          e
        ), l = l.sibling;
  }
  function Vd(l, t, e) {
    switch (l.tag) {
      case 26:
        ba(
          l,
          t,
          e
        ), l.flags & Sa && (l.memoizedState !== null ? oy(
          e,
          Zt,
          l.memoizedState,
          l.memoizedProps
        ) : (l = l.stateNode, (t & 335544128) === t && Fm(e, l)));
        break;
      case 5:
        ba(
          l,
          t,
          e
        ), l.flags & Sa && (l = l.stateNode, (t & 335544128) === t && Fm(e, l));
        break;
      case 3:
      case 4:
        var a = Zt;
        Zt = iu(l.stateNode.containerInfo), ba(
          l,
          t,
          e
        ), Zt = a;
        break;
      case 22:
        l.memoizedState === null && (a = l.alternate, a !== null && a.memoizedState !== null ? (a = Sa, Sa = 16777216, ba(
          l,
          t,
          e
        ), Sa = a) : ba(
          l,
          t,
          e
        ));
        break;
      case 30:
        if ((l.flags & Sa) !== 0 && (a = l.memoizedProps.name, a != null && a !== "auto")) {
          var n = l.stateNode;
          n.paired = null, xt === null && (xt = /* @__PURE__ */ new Map()), xt.set(a, n);
        }
        ba(
          l,
          t,
          e
        );
        break;
      default:
        ba(
          l,
          t,
          e
        );
    }
  }
  function Zd(l) {
    var t = l.alternate;
    if (t !== null && (l = t.child, l !== null)) {
      t.child = null;
      do
        t = l.sibling, l.sibling = null, l = t;
      while (l !== null);
    }
  }
  function Pn(l) {
    var t = l.deletions;
    if ((l.flags & 16) !== 0) {
      if (t !== null)
        for (var e = 0; e < t.length; e++) {
          var a = t[e];
          Wl = a, Kd(
            a,
            l
          );
        }
      Zd(l);
    }
    if (l.subtreeFlags & 10256)
      for (l = l.child; l !== null; )
        Ld(l), l = l.sibling;
  }
  function Ld(l) {
    switch (l.tag) {
      case 0:
      case 11:
      case 15:
        Pn(l), l.flags & 2048 && we(9, l, l.return);
        break;
      case 3:
        Pn(l);
        break;
      case 12:
        Pn(l);
        break;
      case 22:
        var t = l.stateNode;
        l.memoizedState !== null && t._visibility & 2 && (l.return === null || l.return.tag !== 13) ? (t._visibility &= -3, Ei(l)) : Pn(l);
        break;
      default:
        Pn(l);
    }
  }
  function Ei(l) {
    var t = l.deletions;
    if ((l.flags & 16) !== 0) {
      if (t !== null)
        for (var e = 0; e < t.length; e++) {
          var a = t[e];
          Wl = a, Kd(
            a,
            l
          );
        }
      Zd(l);
    }
    for (l = l.child; l !== null; ) {
      switch (t = l, t.tag) {
        case 0:
        case 11:
        case 15:
          we(8, t, t.return), Ei(t);
          break;
        case 22:
          e = t.stateNode, e._visibility & 2 && (e._visibility &= -3, Ei(t));
          break;
        default:
          Ei(t);
      }
      l = l.sibling;
    }
  }
  function Kd(l, t) {
    for (; Wl !== null; ) {
      var e = Wl;
      switch (e.tag) {
        case 0:
        case 11:
        case 15:
          we(8, e, t);
          break;
        case 23:
        case 22:
          if (e.memoizedState !== null && e.memoizedState.cachePool !== null) {
            var a = e.memoizedState.cachePool.pool;
            a != null && a.refCount++;
          }
          break;
        case 24:
          qn(e.memoizedState.cache);
      }
      if (a = e.child, a !== null) a.return = e, Wl = a;
      else
        l: for (e = l; Wl !== null; ) {
          a = Wl;
          var n = a.sibling, u = a.return;
          if (Hd(a), a === e) {
            Wl = null;
            break l;
          }
          if (n !== null) {
            n.return = u, Wl = n;
            break l;
          }
          Wl = u;
        }
    }
  }
  var u0 = {
    getCacheForType: function(l) {
      var t = tt(Gl), e = t.data.get(l);
      return e === void 0 && (e = l(), t.data.set(l, e)), e;
    },
    cacheSignal: function() {
      return tt(Gl).controller.signal;
    }
  }, i0 = typeof WeakMap == "function" ? WeakMap : Map, yl = 0, zl = null, nl = null, il = 0, pl = 0, At = null, Qe = !1, Wa = !1, Xf = !1, Te = 0, ql = 0, Ve = 0, pa = 0, Ni = 0, jt = 0, Ia = 0, lu = null, gt = null, Qf = !1, _i = 0, Jd = 0, zi = 1 / 0, Oi = null, Ze = null, Ul = 0, Kt = null, Ta = null, ue = 0, Vf = 0, Zf = null, $d = null, Pa = null, ln = null, tn = null, tu = 0, xi = null;
  function Ct() {
    return (yl & 2) !== 0 && il !== 0 ? il & -il : G.T !== null ? ls() : Fs();
  }
  function kd() {
    if (jt === 0)
      if ((il & 536870912) === 0 || el) {
        var l = Tu;
        Tu <<= 1, (Tu & 3932160) === 0 && (Tu = 262144), jt = l;
      } else jt = 536870912;
    return l = et.current, l !== null && (l.flags |= 32), jt;
  }
  function en(l, t) {
    if (t != null) {
      var e = l.stateNode, a = e.ref;
      a === null && (a = e.ref = jm(
        re(l.memoizedProps, e)
      )), ln === null && (ln = []), ln.push(t.bind(null, a));
    }
  }
  function St(l, t, e) {
    (l === zl && (pl === 2 || pl === 9) || l.cancelPendingCommit !== null) && (an(l, 0), Le(
      l,
      il,
      jt,
      !1
    )), En(l, e), ((yl & 2) === 0 || l !== zl) && (l === zl && ((yl & 2) === 0 && (pa |= e), ql === 4 && Le(
      l,
      il,
      jt,
      !1
    )), ie(l));
  }
  function Fd(l, t, e) {
    if ((yl & 6) !== 0) throw Error(d(327));
    var a = !e && (t & 127) === 0 && (t & l.expiredLanes) === 0 || Tn(l, t), n = a ? s0(l, t) : Kf(l, t, !0), u = a;
    do {
      if (n === 0) {
        Wa && !a && Le(l, t, 0, !1);
        break;
      } else {
        if (e = l.current.alternate, u && !c0(e)) {
          n = Kf(l, t, !1), u = !1;
          continue;
        }
        if (n === 2) {
          if (u = t, l.errorRecoveryDisabledLanes & u)
            var i = 0;
          else
            i = l.pendingLanes & -536870913, i = i !== 0 ? i : i & 536870912 ? 536870912 : 0;
          if (i !== 0) {
            t = i;
            l: {
              var c = l;
              n = lu;
              var s = c.current.memoizedState.isDehydrated;
              if (s && (an(c, i).flags |= 256), i = Kf(
                c,
                i,
                !1
              ), i !== 2 && i !== 6) {
                if (Xf && !s) {
                  c.errorRecoveryDisabledLanes |= u, pa |= u, n = 4;
                  break l;
                }
                u = gt, gt = n, u !== null && (gt === null ? gt = u : gt.push.apply(
                  gt,
                  u
                ));
              }
              n = i;
            }
            if (u = !1, n !== 2) continue;
          }
        }
        if (n === 1) {
          an(l, 0), Le(l, t, 0, !0);
          break;
        }
        l: {
          switch (a = l, u = n, u) {
            case 0:
            case 1:
              throw Error(d(345));
            case 4:
              if ((t & 4194048) !== t && (t & 62914560) !== t)
                break;
            case 6:
              Le(
                a,
                t,
                jt,
                !Qe
              );
              break l;
            case 2:
              gt = null;
              break;
            case 3:
            case 5:
              break;
            default:
              throw Error(d(329));
          }
          if ((t & 62914560) === t && (n = _i + 300 - Tt(), 10 < n)) {
            if (Le(
              a,
              t,
              jt,
              !Qe
            ), Nu(a, 0, !0) !== 0) break l;
            ue = t, a.timeoutHandle = rs(
              Wd.bind(
                null,
                a,
                e,
                gt,
                Oi,
                Qf,
                t,
                jt,
                pa,
                Ia,
                Qe,
                u,
                "Throttled",
                -0,
                0
              ),
              n
            );
            break l;
          }
          Wd(
            a,
            e,
            gt,
            Oi,
            Qf,
            t,
            jt,
            pa,
            Ia,
            Qe,
            u,
            null,
            -0,
            0
          );
        }
      }
      break;
    } while (!0);
    ie(l);
  }
  function Wd(l, t, e, a, n, u, i, c, s, y, p, E, v, b) {
    l.timeoutHandle = -1;
    var j = t.subtreeFlags, Y = (u & 335544064) === u;
    if (E = null, (Y || j & 8192 || (j & 16785408) === 16785408) && (E = {
      stylesheets: null,
      count: 0,
      imgCount: 0,
      imgBytes: 0,
      suspenseyImages: [],
      waitingForImages: !0,
      waitingForViewTransition: !1,
      unsuspend: Ft
    }, xt = null, Vd(
      t,
      u,
      E
    ), Y && (j = E, Y = l.containerInfo, Y = (Y.nodeType === 9 ? Y : Y.ownerDocument).__reactViewTransition, Y != null && (j.count++, j.waitingForViewTransition = !0, j = su.bind(j), Y.finished.then(j, j))), j = (u & 62914560) === u ? _i - Tt() : (u & 4194048) === u ? Jd - Tt() : 0, j = ry(
      E,
      j
    ), j !== null)) {
      ue = u, l.cancelPendingCommit = j(
        um.bind(
          null,
          l,
          t,
          u,
          e,
          a,
          n,
          i,
          c,
          s,
          y,
          p,
          E,
          null,
          v,
          b
        )
      ), Le(l, u, i, !y);
      return;
    }
    um(
      l,
      t,
      u,
      e,
      a,
      n,
      i,
      c,
      s,
      y,
      p,
      E
    );
  }
  function c0(l) {
    for (var t = l; ; ) {
      var e = t.tag;
      if ((e === 0 || e === 11 || e === 15) && t.flags & 16384 && (e = t.updateQueue, e !== null && (e = e.stores, e !== null)))
        for (var a = 0; a < e.length; a++) {
          var n = e[a], u = n.getSnapshot;
          n = n.value;
          try {
            if (!zt(u(), n)) return !1;
          } catch {
            return !1;
          }
        }
      if (e = t.child, t.subtreeFlags & 16384 && e !== null)
        e.return = t, t = e;
      else {
        if (t === l) break;
        for (; t.sibling === null; ) {
          if (t.return === null || t.return === l) return !0;
          t = t.return;
        }
        t.sibling.return = t.return, t = t.sibling;
      }
    }
    return !0;
  }
  function Le(l, t, e, a) {
    t = Ls(l, t), t &= ~Ni, t &= ~pa, l.suspendedLanes |= t, l.pingedLanes &= ~t, a && (l.warmLanes |= t), a = l.expirationTimes;
    for (var n = t; 0 < n; ) {
      var u = 31 - Nt(n), i = 1 << u;
      a[u] = -1, n &= ~i;
    }
    e !== 0 && Js(l, e, t);
  }
  function Ai() {
    return (yl & 6) === 0 ? (eu(0), !1) : !0;
  }
  function Lf() {
    if (nl !== null) {
      if (pl === 0)
        var l = nl.return;
      else
        l = nl, he = fa = null, Ic(l), Va = null, Gn = 0, l = nl;
      for (; l !== null; )
        pd(l.alternate, l), l = l.return;
      nl = null;
    }
  }
  function an(l, t) {
    var e = l.timeoutHandle;
    return e !== -1 && (l.timeoutHandle = -1, D0(e)), e = l.cancelPendingCommit, e !== null && (l.cancelPendingCommit = null, e()), ue = 0, Lf(), zl = l, nl = e = me(l.current, null), il = t, pl = 0, At = null, Qe = !1, Wa = Tn(l, t), Xf = !1, Ia = jt = Ni = pa = Ve = ql = 0, gt = lu = null, Qf = !1, Te = Ls(l, t), qu(), e;
  }
  function Id(l, t) {
    P = null, G.H = ci, t === Qa || t === Ju ? (t = ur(), pl = 3) : t === Gc ? (t = ur(), pl = 4) : pl = t === vf ? 8 : t !== null && typeof t == "object" && typeof t.then == "function" ? 6 : 1, At = t, nl === null && (ql = 1, fi(
      l,
      Ut(t, l.current)
    ));
  }
  function Pd() {
    var l = et.current;
    return l === null ? !0 : (il & 4194048) === il ? ft === null : (il & 62914560) === il || (il & 536870912) !== 0 ? l === ft : !1;
  }
  function lm() {
    var l = G.H;
    return G.H = ci, l === null ? ci : l;
  }
  function tm() {
    var l = G.A;
    return G.A = u0, l;
  }
  function ji() {
    ql = 4, Qe || (il & 4194048) !== il && et.current !== null || (Wa = !0), (Ve & 134217727) === 0 && (pa & 134217727) === 0 || zl === null || Le(
      zl,
      il,
      jt,
      !1
    );
  }
  function Kf(l, t, e) {
    var a = yl;
    yl |= 2;
    var n = lm(), u = tm();
    (zl !== l || il !== t) && (Oi = null, an(l, t)), t = !1;
    var i = ql;
    l: do
      try {
        if (pl !== 0 && nl !== null) {
          var c = nl, s = At;
          switch (pl) {
            case 8:
              Lf(), i = 6;
              break l;
            case 3:
            case 2:
            case 9:
            case 6:
              et.current === null && (t = !0);
              var y = pl;
              if (pl = 0, At = null, nn(l, c, s, y), e && Wa) {
                i = 0;
                break l;
              }
              break;
            default:
              y = pl, pl = 0, At = null, nn(l, c, s, y);
          }
        }
        f0(), i = ql;
        break;
      } catch (p) {
        Id(l, p);
      }
    while (!0);
    return t && l.shellSuspendCounter++, he = fa = null, yl = a, G.H = n, G.A = u, nl === null && (zl = null, il = 0, qu()), i;
  }
  function f0() {
    for (; nl !== null; ) em(nl);
  }
  function s0(l, t) {
    var e = yl;
    yl |= 2;
    var a = lm(), n = tm();
    zl !== l || il !== t ? (Oi = null, zi = Tt() + 500, an(l, t)) : Wa = Tn(
      l,
      t
    );
    l: do
      try {
        if (pl !== 0 && nl !== null) {
          t = nl;
          var u = At;
          t: switch (pl) {
            case 1:
              pl = 0, At = null, nn(l, t, u, 1);
              break;
            case 2:
            case 9:
              if (ar(u)) {
                pl = 0, At = null, am(t);
                break;
              }
              t = function() {
                pl !== 2 && pl !== 9 || zl !== l || (pl = 7), ie(l);
              }, u.then(t, t);
              break l;
            case 3:
              pl = 7;
              break l;
            case 4:
              pl = 5;
              break l;
            case 7:
              ar(u) ? (pl = 0, At = null, am(t)) : (pl = 0, At = null, nn(l, t, u, 7));
              break;
            case 5:
              var i = null;
              switch (nl.tag) {
                case 26:
                  i = nl.memoizedState;
                case 5:
                case 27:
                  var c = nl;
                  if (i ? $m(i) : c.stateNode.complete) {
                    pl = 0, At = null;
                    var s = c.sibling;
                    if (s !== null) nl = s;
                    else {
                      var y = c.return;
                      y !== null ? (nl = y, Ci(y)) : nl = null;
                    }
                    break t;
                  }
              }
              pl = 0, At = null, nn(l, t, u, 5);
              break;
            case 6:
              pl = 0, At = null, nn(l, t, u, 6);
              break;
            case 8:
              Lf(), ql = 6;
              break l;
            default:
              throw Error(d(462));
          }
        }
        o0();
        break;
      } catch (p) {
        Id(l, p);
      }
    while (!0);
    return he = fa = null, G.H = a, G.A = n, yl = e, nl !== null ? 0 : (zl = null, il = 0, qu(), ql);
  }
  function o0() {
    for (; nl !== null && !xv(); )
      em(nl);
  }
  function em(l) {
    var t = Sd(l.alternate, l, Te);
    l.memoizedProps = l.pendingProps, t === null ? Ci(l) : nl = t;
  }
  function am(l) {
    var t = l, e = t.alternate;
    switch (t.tag) {
      case 15:
      case 0:
        t = rd(
          e,
          t,
          t.pendingProps,
          t.type,
          void 0,
          il
        );
        break;
      case 11:
        t = rd(
          e,
          t,
          t.pendingProps,
          t.type.render,
          t.ref,
          il
        );
        break;
      case 5:
        Ic(t);
        var a = t;
        a === kl && (el ? (Qu(a), a.tag === 5 && a.stateNode != null && (Al = a.stateNode)) : (Qu(a), el = !0));
      default:
        pd(e, t), t = nl = Ko(t, Te), t = Sd(e, t, Te);
    }
    l.memoizedProps = l.pendingProps, t === null ? Ci(l) : nl = t;
  }
  function nn(l, t, e, a) {
    he = fa = null, Ic(t), Va = null, Gn = 0;
    var n = t.return;
    try {
      if (Wh(
        l,
        n,
        t,
        e,
        il
      )) {
        ql = 1, fi(
          l,
          Ut(e, l.current)
        ), nl = null;
        return;
      }
    } catch (u) {
      if (n !== null) throw nl = n, u;
      ql = 1, fi(
        l,
        Ut(e, l.current)
      ), nl = null;
      return;
    }
    t.flags & 32768 ? (el || a === 1 ? l = !0 : Wa || (il & 536870912) !== 0 ? l = !1 : (Qe = l = !0, (a === 2 || a === 9 || a === 3 || a === 6) && (a = et.current, a !== null && a.tag === 13 && (a.flags |= 16384))), nm(t, l)) : Ci(t);
  }
  function Ci(l) {
    var t = l;
    do {
      if ((t.flags & 32768) !== 0) {
        nm(
          t,
          Qe
        );
        return;
      }
      l = t.return;
      var e = t0(
        t.alternate,
        t,
        Te
      );
      if (e !== null) {
        nl = e;
        return;
      }
      if (t = t.sibling, t !== null) {
        nl = t;
        return;
      }
      nl = t = l;
    } while (t !== null);
    ql === 0 && (ql = 5);
  }
  function nm(l, t) {
    do {
      var e = e0(l.alternate, l);
      if (e !== null) {
        e.flags &= 32767, nl = e;
        return;
      }
      if (e = l.return, e !== null && (e.flags |= 32768, e.subtreeFlags = 0, e.deletions = null), !t && (l = l.sibling, l !== null)) {
        nl = l;
        return;
      }
      nl = l = e;
    } while (l !== null);
    ql = 6, nl = null;
  }
  function um(l, t, e, a, n, u, i, c, s, y, p, E) {
    l.cancelPendingCommit = null;
    do
      Di();
    while (Ul !== 0);
    if ((yl & 6) !== 0) throw Error(d(327));
    if (t !== null) {
      if (t === l.current) throw Error(d(177));
      l === zl && (nl = zl = null, il = 0), Ta = t, Kt = l, ue = e, Zf = n, $d = a, r0(
        l,
        t,
        e,
        i,
        c,
        s,
        E
      );
    }
  }
  function r0(l, t, e, a, n, u, i) {
    var c = t.lanes | t.childLanes;
    if (Vf = c, c |= Oc, Bv(
      l,
      e,
      c,
      a,
      n,
      u
    ), ln = null, (e & 335544064) === e ? (tn = Gh(l), a = 10262) : (tn = null, a = 10256), (t.subtreeFlags & a) !== 0 || (t.flags & a) !== 0 ? (l.callbackNode = null, l.callbackPriority = 0, g0(bu, function() {
      return Ff(), null;
    })) : (l.callbackNode = null, l.callbackPriority = 0), yi = !1, a = (t.flags & 13878) !== 0, (t.subtreeFlags & 13878) !== 0 || a) {
      a = G.T, G.T = null, n = F.p, F.p = 2, u = yl, yl |= 4;
      try {
        a0(l, t, e);
      } finally {
        yl = u, F.p = n, G.T = a;
      }
    }
    Ul = 1, yi ? Pa = B0(
      i,
      l.containerInfo,
      tn,
      Jf,
      $f,
      m0,
      kf,
      Ff,
      d0
    ) : (Jf(), $f(), kf());
  }
  function d0(l) {
    if (Ul !== 0) {
      var t = Kt.onRecoverableError;
      t(l, { componentStack: null });
    }
  }
  function m0() {
    Ul === 3 && (Ul = 0, Xd(Ta, Kt), Ul = 4);
  }
  function Jf() {
    if (Ul === 1) {
      Ul = 0;
      var l = Kt, t = Ta, e = ue, a = (t.flags & 13878) !== 0;
      if ((t.subtreeFlags & 13878) !== 0 || a) {
        a = G.T, G.T = null;
        var n = F.p;
        F.p = 2;
        var u = yl;
        yl |= 4;
        try {
          Wn = bi = !1, Gd(t, l, e), e = fs;
          var i = qo(l.containerInfo), c = e.focusedElem, s = e.selectionRange;
          if (i !== c && c && c.ownerDocument && Ho(
            c.ownerDocument.documentElement,
            c
          )) {
            if (s !== null && Tc(c)) {
              var y = s.start, p = s.end;
              if (p === void 0 && (p = y), "selectionStart" in c)
                c.selectionStart = y, c.selectionEnd = Math.min(
                  p,
                  c.value.length
                );
              else {
                var E = c.ownerDocument || document, v = E && E.defaultView || window;
                if (v.getSelection) {
                  var b = v.getSelection(), j = c.textContent.length, Y = Math.min(s.start, j), ll = s.end === void 0 ? Y : Math.min(s.end, j);
                  !b.extend && Y > ll && (i = ll, ll = Y, Y = i);
                  var h = Uo(
                    c,
                    Y
                  ), r = Uo(
                    c,
                    ll
                  );
                  if (h && r && (b.rangeCount !== 1 || b.anchorNode !== h.node || b.anchorOffset !== h.offset || b.focusNode !== r.node || b.focusOffset !== r.offset)) {
                    var S = E.createRange();
                    S.setStart(h.node, h.offset), b.removeAllRanges(), Y > ll ? (b.addRange(S), b.extend(r.node, r.offset)) : (S.setEnd(r.node, r.offset), b.addRange(S));
                  }
                }
              }
            }
            for (E = [], b = c; b = b.parentNode; )
              b.nodeType === 1 && E.push({
                element: b,
                left: b.scrollLeft,
                top: b.scrollTop
              });
            for (typeof c.focus == "function" && c.focus(), c = 0; c < E.length; c++) {
              var T = E[c];
              T.element.scrollLeft = T.left, T.element.scrollTop = T.top;
            }
          }
          mn = !!cs, fs = cs = null;
        } finally {
          yl = u, F.p = n, G.T = a;
        }
      }
      l.current = t, Ul = 2;
    }
  }
  function $f() {
    if (Ul === 2) {
      Ul = 0;
      var l = Kt, t = Ta, e = (t.flags & 8772) !== 0;
      if ((t.subtreeFlags & 8772) !== 0 || e) {
        e = G.T, G.T = null;
        var a = F.p;
        F.p = 2;
        var n = yl;
        yl |= 4;
        try {
          Md(l, t.alternate, t);
        } finally {
          yl = n, F.p = a, G.T = e;
        }
      }
      Ul = 3;
    }
  }
  function kf() {
    if (Ul === 4 || Ul === 3) {
      Ul = 0;
      var l = Pa;
      Pa = null, Av();
      var t = Kt, e = Ta, a = ue, n = $d, u = (a & 335544064) === a ? 10262 : 10256;
      if ((e.subtreeFlags & u) !== 0 || (e.flags & u) !== 0 ? Ul = 5 : (Ul = 0, Ta = Kt = null, im(t, t.pendingLanes)), u = t.pendingLanes, u === 0 && (Ze = null), ac(a), e = e.stateNode, Et && typeof Et.onCommitFiberRoot == "function")
        try {
          Et.onCommitFiberRoot(
            pn,
            e,
            void 0,
            (e.current.flags & 128) === 128
          );
        } catch {
        }
      if (n !== null) {
        e = G.T, u = F.p, F.p = 2, G.T = null;
        try {
          for (var i = t.onRecoverableError, c = 0; c < n.length; c++) {
            var s = n[c];
            i(s.value, {
              componentStack: s.stack
            });
          }
        } finally {
          G.T = e, F.p = u;
        }
      }
      if (n = ln, i = tn, tn = null, n !== null && (ln = null, i === null && (i = []), l !== null))
        for (s = 0; s < n.length; s++)
          e = (0, n[s])(
            i
          ), e !== void 0 && l.finished.finally(e);
      (ue & 3) !== 0 && Di(), ie(t), u = t.pendingLanes, (a & 261930) !== 0 && (u & 42) !== 0 ? t === xi ? tu++ : (tu = 0, xi = t) : (tu = 0, xi = null), eu(0);
    }
  }
  function im(l, t) {
    (l.pooledCacheLanes &= t) === 0 && (t = l.pooledCache, t != null && (l.pooledCache = null, qn(t)));
  }
  function Di() {
    return Pa !== null && (Pa.skipTransition(), Pa = null), Jf(), $f(), kf(), Ff();
  }
  function Ff() {
    if (Ul !== 5) return !1;
    var l = Kt, t = Vf;
    Vf = 0;
    var e = ac(ue), a = G.T, n = F.p;
    try {
      F.p = 32 > e ? 32 : e, G.T = null, e = Zf, Zf = null;
      var u = Kt, i = ue;
      if (Ul = 0, Ta = Kt = null, ue = 0, (yl & 6) !== 0) throw Error(d(331));
      var c = yl;
      if (yl |= 4, Ld(u.current), Qd(
        u,
        u.current,
        i,
        e
      ), yl = c, eu(0, !1), Et && typeof Et.onPostCommitFiberRoot == "function")
        try {
          Et.onPostCommitFiberRoot(pn, u);
        } catch {
        }
      return !0;
    } finally {
      F.p = n, G.T = a, im(l, t);
    }
  }
  function cm(l, t, e) {
    t = Ut(e, t), t = mf(l.stateNode, t, 2), l = qe(l, t, 2), l !== null && (En(l, 2), ie(l));
  }
  function Tl(l, t, e) {
    if (l.tag === 3)
      cm(l, l, e);
    else
      for (; t !== null; ) {
        if (t.tag === 3) {
          cm(
            t,
            l,
            e
          );
          break;
        } else if (t.tag === 1) {
          var a = t.stateNode;
          if (typeof t.type.getDerivedStateFromError == "function" || typeof a.componentDidCatch == "function" && (Ze === null || !Ze.has(a))) {
            l = Ut(e, l), e = ad(2), a = qe(t, e, 2), a !== null && (nd(
              e,
              a,
              t,
              l
            ), En(a, 2), ie(a));
            break;
          }
        }
        t = t.return;
      }
  }
  function Wf(l, t, e) {
    var a = l.pingCache;
    if (a === null) {
      a = l.pingCache = new i0();
      var n = /* @__PURE__ */ new Set();
      a.set(t, n);
    } else
      n = a.get(t), n === void 0 && (n = /* @__PURE__ */ new Set(), a.set(t, n));
    n.has(e) || (Xf = !0, n.add(e), l = v0.bind(null, l, t, e), t.then(l, l));
  }
  function v0(l, t, e) {
    var a = l.pingCache;
    a !== null && a.delete(t), l.pingedLanes |= l.suspendedLanes & e, l.warmLanes &= ~e, zl === l && (il & e) === e && ((ql === 4 || ql === 3 && (il & 62914560) === il && 300 > Tt() - _i) && (yl & 2) === 0 ? an(l, 0) : Ni |= e, Ia === il && (Ia = 0)), ie(l);
  }
  function fm(l, t) {
    t === 0 && (t = Ks()), l = ua(l, t), l !== null && (En(l, t), ie(l));
  }
  function h0(l) {
    var t = l.memoizedState, e = 0;
    t !== null && (e = t.retryLane), fm(l, e);
  }
  function y0(l, t) {
    var e = 0;
    switch (l.tag) {
      case 31:
      case 13:
        var a = l.stateNode, n = l.memoizedState;
        n !== null && (e = n.retryLane);
        break;
      case 19:
        a = l.stateNode;
        break;
      case 22:
        a = l.stateNode._retryCache;
        break;
      default:
        throw Error(d(314));
    }
    a !== null && a.delete(t), fm(l, e);
  }
  function g0(l, t) {
    return Pi(l, t);
  }
  var un = null, cn = null, If = !1, Ri = !1, Pf = !1, Ke = 0;
  function ie(l) {
    l !== cn && l.next === null && (cn === null ? un = cn = l : cn = cn.next = l), Ri = !0, If || (If = !0, b0());
  }
  function eu(l, t) {
    if (!Pf && Ri) {
      Pf = !0;
      do
        for (var e = !1, a = un; a !== null; ) {
          if (l !== 0) {
            var n = a.pendingLanes;
            if (n === 0) var u = 0;
            else {
              var i = a.suspendedLanes, c = a.pingedLanes;
              u = (1 << 31 - Nt(42 | l) + 1) - 1, u &= n & ~(i & ~c), u = u & 201326741 ? u & 201326741 | 1 : u ? u | 2 : 0;
            }
            u !== 0 && (e = !0, dm(a, u));
          } else
            u = il, u = Nu(
              a,
              a === zl ? u : 0,
              a.cancelPendingCommit !== null || a.timeoutHandle !== -1
            ), (u & 3) === 0 || Tn(a, u) || (e = !0, dm(a, u));
          a = a.next;
        }
      while (e);
      Pf = !1;
    }
  }
  function S0() {
    sm();
  }
  function sm() {
    Ri = If = !1;
    var l = 0;
    Ke !== 0 && C0() && (l = Ke);
    for (var t = Tt(), e = null, a = un; a !== null; ) {
      var n = a.next, u = om(a, t);
      u === 0 ? (a.next = null, e === null ? un = n : e.next = n, n === null && (cn = e)) : (e = a, (l !== 0 || (u & 3) !== 0) && (Ri = !0)), a = n;
    }
    Ul !== 0 && Ul !== 5 || eu(l), Ke !== 0 && (Ke = 0);
  }
  function om(l, t) {
    for (var e = l.suspendedLanes, a = l.pingedLanes, n = l.expirationTimes, u = l.pendingLanes & -62914561; 0 < u; ) {
      var i = 31 - Nt(u), c = 1 << i, s = n[i];
      s === -1 ? ((c & e) === 0 || (c & a) !== 0) && (n[i] = qv(c, t)) : s <= t && (l.expiredLanes |= c), u &= ~c;
    }
    if (t = zl, e = il, e = Nu(
      l,
      l === t ? e : 0,
      l.cancelPendingCommit !== null || l.timeoutHandle !== -1
    ), a = l.callbackNode, e === 0 || l === t && (pl === 2 || pl === 9) || l.cancelPendingCommit !== null)
      return a !== null && a !== null && lc(a), l.callbackNode = null, l.callbackPriority = 0;
    if ((e & 3) === 0 || Tn(l, e)) {
      if (t = e & -e, t === l.callbackPriority) return t;
      switch (a !== null && lc(a), ac(e)) {
        case 2:
        case 8:
          e = Vs;
          break;
        case 32:
          e = bu;
          break;
        case 268435456:
          e = Zs;
          break;
        default:
          e = bu;
      }
      return a = rm.bind(null, l), e = Pi(e, a), l.callbackPriority = t, l.callbackNode = e, t;
    }
    return a !== null && a !== null && lc(a), l.callbackPriority = 2, l.callbackNode = null, 2;
  }
  function rm(l, t) {
    if (Ul !== 0 && Ul !== 5)
      return l.callbackNode = null, l.callbackPriority = 0, null;
    var e = l.callbackNode;
    if (Di() && l.callbackNode !== e)
      return null;
    var a = il;
    return a = Nu(
      l,
      l === zl ? a : 0,
      l.cancelPendingCommit !== null || l.timeoutHandle !== -1
    ), a === 0 ? null : (Fd(l, a, t), om(l, Tt()), l.callbackNode != null && l.callbackNode === e ? rm.bind(null, l) : null);
  }
  function dm(l, t) {
    if (Di()) return null;
    Fd(l, t, !0);
  }
  function b0() {
    R0(function() {
      (yl & 6) !== 0 ? Pi(
        Qs,
        S0
      ) : sm();
    });
  }
  function ls() {
    if (Ke === 0) {
      var l = ra;
      l === 0 && (l = pu, pu <<= 1, (pu & 261888) === 0 && (pu = 256)), Ke = l;
    }
    return Ke;
  }
  function mm(l) {
    return l == null || typeof l == "symbol" || typeof l == "boolean" ? null : typeof l == "function" ? l : Au(l);
  }
  function p0(l, t, e, a, n) {
    if (t === "submit" && e && e.stateNode === n) {
      var u = mm(
        (n[mt] || null).action
      ), i = a.submitter;
      i && (t = (t = i[mt] || null) ? mm(t.formAction) : i.getAttribute("formAction"), t !== null && (u = t, i = null));
      var c = new Ru(
        "action",
        "action",
        null,
        a,
        n
      );
      l.push({
        event: c,
        listeners: [
          {
            instance: null,
            listener: function() {
              if (a.defaultPrevented) {
                if (Ke !== 0) {
                  var s = new FormData(n, i);
                  ff(
                    e,
                    {
                      pending: !0,
                      data: s,
                      method: n.method,
                      action: u
                    },
                    null,
                    s
                  );
                }
              } else
                typeof u == "function" && (c.preventDefault(), s = new FormData(n, i), ff(
                  e,
                  {
                    pending: !0,
                    data: s,
                    method: n.method,
                    action: u
                  },
                  u,
                  s
                ));
            },
            currentTarget: n
          }
        ]
      });
    }
  }
  for (var ts = 0; ts < zc.length; ts++) {
    var es = zc[ts], T0 = es.toLowerCase(), E0 = es[0].toUpperCase() + es.slice(1);
    Qt(
      T0,
      "on" + E0
    );
  }
  Qt(Go, "onAnimationEnd"), Qt(wo, "onAnimationIteration"), Qt(Xo, "onAnimationStart"), Qt("dblclick", "onDoubleClick"), Qt("focusin", "onFocus"), Qt("focusout", "onBlur"), Qt(Dh, "onTransitionRun"), Qt(Rh, "onTransitionStart"), Qt(Mh, "onTransitionCancel"), Qt(Qo, "onTransitionEnd"), Aa("onMouseEnter", ["mouseout", "mouseover"]), Aa("onMouseLeave", ["mouseout", "mouseover"]), Aa("onPointerEnter", ["pointerout", "pointerover"]), Aa("onPointerLeave", ["pointerout", "pointerover"]), ea(
    "onChange",
    "change click focusin focusout input keydown keyup selectionchange".split(" ")
  ), ea(
    "onSelect",
    "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(
      " "
    )
  ), ea("onBeforeInput", [
    "compositionend",
    "keypress",
    "textInput",
    "paste"
  ]), ea(
    "onCompositionEnd",
    "compositionend focusout keydown keypress keyup mousedown".split(" ")
  ), ea(
    "onCompositionStart",
    "compositionstart focusout keydown keypress keyup mousedown".split(" ")
  ), ea(
    "onCompositionUpdate",
    "compositionupdate focusout keydown keypress keyup mousedown".split(" ")
  );
  var au = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(
    " "
  ), N0 = new Set(
    "beforetoggle cancel close invalid load scroll scrollend toggle".split(" ").concat(au)
  );
  function vm(l, t) {
    t = (t & 4) !== 0;
    for (var e = 0; e < l.length; e++) {
      var a = l[e], n = a.event;
      a = a.listeners;
      l: {
        var u = void 0;
        if (t)
          for (var i = a.length - 1; 0 <= i; i--) {
            var c = a[i], s = c.instance, y = c.currentTarget;
            if (c = c.listener, s !== u && n.isPropagationStopped())
              break l;
            u = c, n.currentTarget = y;
            try {
              u(n);
            } catch (p) {
              Hu(p);
            }
            n.currentTarget = null, u = s;
          }
        else
          for (i = 0; i < a.length; i++) {
            if (c = a[i], s = c.instance, y = c.currentTarget, c = c.listener, s !== u && n.isPropagationStopped())
              break l;
            u = c, n.currentTarget = y;
            try {
              u(n);
            } catch (p) {
              Hu(p);
            }
            n.currentTarget = null, u = s;
          }
      }
    }
  }
  function ul(l, t) {
    var e = t[Is];
    e === void 0 && (e = t[Is] = /* @__PURE__ */ new Set());
    var a = l + "__bubble";
    e.has(a) || (hm(t, l, 2, !1), e.add(a));
  }
  function as(l, t, e) {
    var a = 0;
    t && (a |= 4), hm(
      e,
      l,
      a,
      t
    );
  }
  var Mi = "_reactListening" + Math.random().toString(36).slice(2);
  function ns(l) {
    if (!l[Mi]) {
      l[Mi] = !0, to.forEach(function(e) {
        e !== "selectionchange" && (N0.has(e) || as(e, !1, l), as(e, !0, l));
      });
      var t = l.nodeType === 9 ? l : l.ownerDocument;
      t === null || t[Mi] || (t[Mi] = !0, as("selectionchange", !1, t));
    }
  }
  function hm(l, t, e, a) {
    switch (nv(t)) {
      case 2:
        var n = hy;
        break;
      case 8:
        n = yy;
        break;
      default:
        n = _s;
    }
    e = n.bind(
      null,
      t,
      e,
      l
    ), n = void 0, !rc || t !== "touchstart" && t !== "touchmove" && t !== "wheel" || (n = !0), a ? n !== void 0 ? l.addEventListener(t, e, {
      capture: !0,
      passive: n
    }) : l.addEventListener(t, e, !0) : n !== void 0 ? l.addEventListener(t, e, {
      passive: n
    }) : l.addEventListener(t, e, !1);
  }
  function us(l, t, e, a, n) {
    var u = a;
    if ((t & 1) === 0 && (t & 2) === 0 && a !== null)
      l: for (; ; ) {
        if (a === null) return;
        var i = a.tag;
        if (i === 3 || i === 4) {
          var c = a.stateNode.containerInfo;
          if (c === n) break;
          if (i === 4)
            for (i = a.return; i !== null; ) {
              var s = i.tag;
              if ((s === 3 || s === 4) && i.stateNode.containerInfo === n)
                return;
              i = i.return;
            }
          for (; c !== null; ) {
            if (i = ta(c), i === null) return;
            if (s = i.tag, s === 5 || s === 6 || s === 26 || s === 27) {
              a = u = i;
              continue l;
            }
            c = c.parentNode;
          }
        }
        a = a.return;
      }
    ho(function() {
      var y = u, p = sc(e), E = [];
      l: {
        var v = Vo.get(l);
        if (v !== void 0) {
          var b = Ru, j = l;
          switch (l) {
            case "keypress":
              if (Cu(e) === 0) break l;
            case "keydown":
            case "keyup":
              b = ch;
              break;
            case "focusin":
              j = "focus", b = hc;
              break;
            case "focusout":
              j = "blur", b = hc;
              break;
            case "beforeblur":
            case "afterblur":
              b = hc;
              break;
            case "click":
              if (e.button === 2) break l;
            case "auxclick":
            case "dblclick":
            case "mousedown":
            case "mousemove":
            case "mouseup":
            case "mouseout":
            case "mouseover":
            case "contextmenu":
              b = So;
              break;
            case "drag":
            case "dragend":
            case "dragenter":
            case "dragexit":
            case "dragleave":
            case "dragover":
            case "dragstart":
            case "drop":
              b = kv;
              break;
            case "touchcancel":
            case "touchend":
            case "touchmove":
            case "touchstart":
              b = dh;
              break;
            case Go:
            case wo:
            case Xo:
              b = Iv;
              break;
            case Qo:
              b = vh;
              break;
            case "scroll":
            case "scrollend":
              b = Jv;
              break;
            case "wheel":
              b = yh;
              break;
            case "copy":
            case "cut":
            case "paste":
              b = lh;
              break;
            case "gotpointercapture":
            case "lostpointercapture":
            case "pointercancel":
            case "pointerdown":
            case "pointermove":
            case "pointerout":
            case "pointerover":
            case "pointerup":
              b = po;
              break;
            case "submit":
              b = oh;
              break;
            case "toggle":
            case "beforetoggle":
              b = Sh;
          }
          var Y = (t & 4) !== 0, ll = !Y && (l === "scroll" || l === "scrollend"), h = Y ? v !== null ? v + "Capture" : null : v;
          Y = [];
          for (var r = y, S; r !== null; ) {
            var T = r;
            if (S = T.stateNode, T = T.tag, T !== 5 && T !== 26 && T !== 27 || S === null || h === null || (T = zn(r, h), T != null && Y.push(
              nu(r, T, S)
            )), ll) break;
            r = r.return;
          }
          0 < Y.length && (v = new b(
            v,
            j,
            null,
            e,
            p
          ), E.push({ event: v, listeners: Y }));
        }
      }
      if ((t & 7) === 0) {
        l: {
          if (b = l === "mouseover" || l === "pointerover", v = l === "mouseout" || l === "pointerout", b && e !== fc && (j = e.relatedTarget || e.fromElement) && (ta(j) || j[za]))
            break l;
          (v || b) && (j = p.window === p ? p : (b = p.ownerDocument) ? b.defaultView || b.parentWindow : window, v ? (b = e.relatedTarget || e.toElement, v = y, b = b ? ta(b) : null, b !== null && (ll = q(b), Y = b.tag, b !== ll || Y !== 5 && Y !== 27 && Y !== 6) && (b = null)) : (v = null, b = y), v !== b && (Y = So, T = "onMouseLeave", h = "onMouseEnter", r = "mouse", (l === "pointerout" || l === "pointerover") && (Y = po, T = "onPointerLeave", h = "onPointerEnter", r = "pointer"), ll = v == null ? j : _n(v), S = b == null ? j : _n(b), j = new Y(
            T,
            r + "leave",
            v,
            e,
            p
          ), j.target = ll, j.relatedTarget = S, T = null, ta(p) === y && (Y = new Y(
            h,
            r + "enter",
            b,
            e,
            p
          ), Y.target = S, Y.relatedTarget = ll, T = Y), ll = T, Y = v && b ? Zl(
            v,
            b,
            _0
          ) : null, v !== null && ym(
            E,
            j,
            v,
            Y,
            !1
          ), b !== null && ll !== null && ym(
            E,
            ll,
            b,
            Y,
            !0
          )));
        }
        l: {
          if (v = y ? _n(y) : window, b = v.nodeName && v.nodeName.toLowerCase(), b === "select" || b === "input" && v.type === "file")
            var H = Ao;
          else if (Oo(v))
            if (jo)
              H = Ah;
            else {
              H = Oh;
              var cl = zh;
            }
          else
            b = v.nodeName, !b || b.toLowerCase() !== "input" || v.type !== "checkbox" && v.type !== "radio" ? y && cc(y.elementType) && (H = Ao) : H = xh;
          if (H && (H = H(l, y))) {
            xo(
              E,
              H,
              e,
              p
            );
            break l;
          }
          cl && cl(l, v, y);
        }
        switch (cl = y ? _n(y) : window, l) {
          case "focusin":
            (Oo(cl) || cl.contentEditable === "true") && (Ua = cl, Ec = y, Mn = null);
            break;
          case "focusout":
            Mn = Ec = Ua = null;
            break;
          case "mousedown":
            Nc = !0;
            break;
          case "contextmenu":
          case "mouseup":
          case "dragend":
            Nc = !1, Bo(E, e, p);
            break;
          case "selectionchange":
            if (Ch) break;
          case "keydown":
          case "keyup":
            Bo(E, e, p);
        }
        var Z;
        if (gc)
          l: {
            switch (l) {
              case "compositionstart":
                var $ = "onCompositionStart";
                break l;
              case "compositionend":
                $ = "onCompositionEnd";
                break l;
              case "compositionupdate":
                $ = "onCompositionUpdate";
                break l;
            }
            $ = void 0;
          }
        else
          Ma ? _o(l, e) && ($ = "onCompositionEnd") : l === "keydown" && e.keyCode === 229 && ($ = "onCompositionStart");
        $ && (To && e.locale !== "ko" && (Ma || $ !== "onCompositionStart" ? $ === "onCompositionEnd" && Ma && (Z = yo()) : (xe = p, dc = "value" in xe ? xe.value : xe.textContent, Ma = !0)), cl = Ui(y, $), 0 < cl.length && ($ = new bo(
          $,
          l,
          null,
          e,
          p
        ), E.push({ event: $, listeners: cl }), Z ? $.data = Z : (Z = zo(e), Z !== null && ($.data = Z)))), (Z = ph ? Th(l, e) : Eh(l, e)) && ($ = Ui(y, "onBeforeInput"), 0 < $.length && (cl = new bo(
          "onBeforeInput",
          "beforeinput",
          null,
          e,
          p
        ), E.push({
          event: cl,
          listeners: $
        }), cl.data = Z)), p0(
          E,
          l,
          y,
          e,
          p
        );
      }
      vm(E, t);
    });
  }
  function nu(l, t, e) {
    return {
      instance: l,
      listener: t,
      currentTarget: e
    };
  }
  function Ui(l, t) {
    for (var e = t + "Capture", a = []; l !== null; ) {
      var n = l, u = n.stateNode;
      if (n = n.tag, n !== 5 && n !== 26 && n !== 27 || u === null || (n = zn(l, e), n != null && a.unshift(
        nu(l, n, u)
      ), n = zn(l, t), n != null && a.push(
        nu(l, n, u)
      )), l.tag === 3) return a;
      l = l.return;
    }
    return [];
  }
  function _0(l) {
    if (l === null) return null;
    do
      l = l.return;
    while (l && l.tag !== 5 && l.tag !== 27);
    return l || null;
  }
  function ym(l, t, e, a, n) {
    for (var u = t._reactName, i = []; e !== null && e !== a; ) {
      var c = e, s = c.alternate, y = c.stateNode;
      if (c = c.tag, s !== null && s === a) break;
      c !== 5 && c !== 26 && c !== 27 || y === null || (s = y, n ? (y = zn(e, u), y != null && i.unshift(
        nu(e, y, s)
      )) : n || (y = zn(e, u), y != null && i.push(
        nu(e, y, s)
      ))), e = e.return;
    }
    i.length !== 0 && l.push({ event: t, listeners: i });
  }
  var z0 = /\r\n?/g, O0 = /\u0000|\uFFFD/g;
  function gm(l) {
    return (typeof l == "string" ? l : "" + l).replace(z0, `
`).replace(O0, "");
  }
  function Sm(l, t) {
    return t = gm(t), gm(l) === t;
  }
  function El(l, t, e, a, n, u) {
    switch (e) {
      case "children":
        if (typeof a == "string")
          t === "body" || t === "textarea" && a === "" || Ca(l, a);
        else if (typeof a == "number" || typeof a == "bigint")
          t !== "body" && Ca(l, "" + a);
        else return;
        break;
      case "className":
        xu(l, "class", a);
        break;
      case "tabIndex":
        xu(l, "tabindex", a);
        break;
      case "dir":
      case "role":
      case "viewBox":
      case "width":
      case "height":
        xu(l, e, a);
        break;
      case "style":
        mo(l, a, u);
        return;
      case "data":
        if (t !== "object") {
          xu(l, "data", a);
          break;
        }
      case "src":
      case "href":
        if (a === "" && (t !== "a" || e !== "href")) {
          l.removeAttribute(e);
          break;
        }
        if (a == null || typeof a == "function" || typeof a == "symbol" || typeof a == "boolean") {
          l.removeAttribute(e);
          break;
        }
        a = Au(a), l.setAttribute(e, a);
        break;
      case "action":
      case "formAction":
        if (typeof a == "function") {
          l.setAttribute(
            e,
            "javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')"
          );
          break;
        } else
          typeof u == "function" && (e === "formAction" ? (t !== "input" && El(l, t, "name", n.name, n, null), El(
            l,
            t,
            "formEncType",
            n.formEncType,
            n,
            null
          ), El(
            l,
            t,
            "formMethod",
            n.formMethod,
            n,
            null
          ), El(
            l,
            t,
            "formTarget",
            n.formTarget,
            n,
            null
          )) : (El(l, t, "encType", n.encType, n, null), El(l, t, "method", n.method, n, null), El(l, t, "target", n.target, n, null)));
        if (a == null || typeof a == "symbol" || typeof a == "boolean") {
          l.removeAttribute(e);
          break;
        }
        a = Au(a), l.setAttribute(e, a);
        break;
      case "onClick":
        a != null && (l.onclick = Ft);
        return;
      case "onScroll":
        a != null && ul("scroll", l);
        return;
      case "onScrollEnd":
        a != null && ul("scrollend", l);
        return;
      case "dangerouslySetInnerHTML":
        if (a != null) {
          if (typeof a != "object" || !("__html" in a))
            throw Error(d(61));
          if (e = a.__html, e != null) {
            if (n.children != null) throw Error(d(60));
            u?.__html !== e && (l.innerHTML = e);
          }
        }
        break;
      case "multiple":
        l.multiple = a && typeof a != "function" && typeof a != "symbol";
        break;
      case "muted":
        l.muted = a && typeof a != "function" && typeof a != "symbol";
        break;
      case "suppressContentEditableWarning":
      case "suppressHydrationWarning":
      case "defaultValue":
      case "defaultChecked":
      case "innerHTML":
      case "ref":
        break;
      case "autoFocus":
        break;
      case "xlinkHref":
        if (a == null || typeof a == "function" || typeof a == "boolean" || typeof a == "symbol") {
          l.removeAttribute("xlink:href");
          break;
        }
        e = Au(a), l.setAttributeNS(
          "http://www.w3.org/1999/xlink",
          "xlink:href",
          e
        );
        break;
      case "contentEditable":
      case "spellCheck":
      case "draggable":
      case "value":
      case "autoReverse":
      case "externalResourcesRequired":
      case "focusable":
      case "preserveAlpha":
        a != null && typeof a != "function" && typeof a != "symbol" ? l.setAttribute(e, a) : l.removeAttribute(e);
        break;
      case "inert":
      case "allowFullScreen":
      case "async":
      case "autoPlay":
      case "controls":
      case "credentialless":
      case "default":
      case "defer":
      case "disabled":
      case "disablePictureInPicture":
      case "disableRemotePlayback":
      case "formNoValidate":
      case "hidden":
      case "loop":
      case "noModule":
      case "noValidate":
      case "open":
      case "playsInline":
      case "readOnly":
      case "required":
      case "reversed":
      case "scoped":
      case "seamless":
      case "itemScope":
        a && typeof a != "function" && typeof a != "symbol" ? l.setAttribute(e, "") : l.removeAttribute(e);
        break;
      case "capture":
      case "download":
        a === !0 ? l.setAttribute(e, "") : a !== !1 && a != null && typeof a != "function" && typeof a != "symbol" ? l.setAttribute(e, a) : l.removeAttribute(e);
        break;
      case "cols":
      case "rows":
      case "size":
      case "span":
        a != null && typeof a != "function" && typeof a != "symbol" && !isNaN(a) && 1 <= a ? l.setAttribute(e, a) : l.removeAttribute(e);
        break;
      case "rowSpan":
      case "start":
        a == null || typeof a == "function" || typeof a == "symbol" || isNaN(a) ? l.removeAttribute(e) : l.setAttribute(e, a);
        break;
      case "popover":
        ul("beforetoggle", l), ul("toggle", l), Ou(l, "popover", a);
        break;
      case "xlinkActuate":
        se(
          l,
          "http://www.w3.org/1999/xlink",
          "xlink:actuate",
          a
        );
        break;
      case "xlinkArcrole":
        se(
          l,
          "http://www.w3.org/1999/xlink",
          "xlink:arcrole",
          a
        );
        break;
      case "xlinkRole":
        se(
          l,
          "http://www.w3.org/1999/xlink",
          "xlink:role",
          a
        );
        break;
      case "xlinkShow":
        se(
          l,
          "http://www.w3.org/1999/xlink",
          "xlink:show",
          a
        );
        break;
      case "xlinkTitle":
        se(
          l,
          "http://www.w3.org/1999/xlink",
          "xlink:title",
          a
        );
        break;
      case "xlinkType":
        se(
          l,
          "http://www.w3.org/1999/xlink",
          "xlink:type",
          a
        );
        break;
      case "xmlBase":
        se(
          l,
          "http://www.w3.org/XML/1998/namespace",
          "xml:base",
          a
        );
        break;
      case "xmlLang":
        se(
          l,
          "http://www.w3.org/XML/1998/namespace",
          "xml:lang",
          a
        );
        break;
      case "xmlSpace":
        se(
          l,
          "http://www.w3.org/XML/1998/namespace",
          "xml:space",
          a
        );
        break;
      case "is":
        Ou(l, "is", a);
        break;
      case "innerText":
      case "textContent":
        return;
      default:
        if (!(2 < e.length) || e[0] !== "o" && e[0] !== "O" || e[1] !== "n" && e[1] !== "N")
          e = Lv.get(e) || e, Ou(l, e, a);
        else return;
    }
    ml = !0;
  }
  function is(l, t, e, a, n, u) {
    switch (e) {
      case "style":
        mo(l, a, u);
        return;
      case "dangerouslySetInnerHTML":
        if (a != null) {
          if (typeof a != "object" || !("__html" in a))
            throw Error(d(61));
          if (e = a.__html, e != null) {
            if (n.children != null) throw Error(d(60));
            u?.__html !== e && (l.innerHTML = e);
          }
        }
        break;
      case "children":
        if (typeof a == "string") Ca(l, a);
        else if (typeof a == "number" || typeof a == "bigint")
          Ca(l, "" + a);
        else return;
        break;
      case "onScroll":
        a != null && ul("scroll", l);
        return;
      case "onScrollEnd":
        a != null && ul("scrollend", l);
        return;
      case "onClick":
        a != null && (l.onclick = Ft);
        return;
      case "suppressContentEditableWarning":
      case "suppressHydrationWarning":
      case "innerHTML":
      case "ref":
        return;
      case "innerText":
      case "textContent":
        return;
      default:
        if (!eo.hasOwnProperty(e))
          l: {
            if (e[0] === "o" && e[1] === "n" && (n = e.endsWith("Capture"), u = e.slice(2, n ? e.length - 7 : void 0), t = l[mt] || null, t = t != null ? t[e] : null, typeof t == "function" && l.removeEventListener(u, t, n), typeof a == "function")) {
              typeof t != "function" && t !== null && (e in l ? l[e] = null : l.hasAttribute(e) && l.removeAttribute(e)), l.addEventListener(u, a, n);
              break l;
            }
            ml = !0, e in l ? l[e] = a : a === !0 ? l.setAttribute(e, "") : Ou(l, e, a);
          }
        return;
    }
    ml = !0;
  }
  function ut(l, t, e) {
    switch (t) {
      case "div":
      case "span":
      case "svg":
      case "path":
      case "a":
      case "g":
      case "p":
      case "li":
        break;
      case "img":
        ul("error", l), ul("load", l);
        var a = !1, n = !1, u;
        for (u in e)
          if (e.hasOwnProperty(u)) {
            var i = e[u];
            if (i != null)
              switch (u) {
                case "src":
                  a = !0;
                  break;
                case "srcSet":
                  n = !0;
                  break;
                case "children":
                case "dangerouslySetInnerHTML":
                  throw Error(d(137, t));
                default:
                  El(l, t, u, i, e, null);
              }
          }
        n && El(l, t, "srcSet", e.srcSet, e, null), a && El(l, t, "src", e.src, e, null);
        return;
      case "input":
        ul("invalid", l);
        var c = u = i = n = null, s = null, y = null;
        for (a in e)
          if (e.hasOwnProperty(a)) {
            var p = e[a];
            if (p != null)
              switch (a) {
                case "name":
                  n = p;
                  break;
                case "type":
                  i = p;
                  break;
                case "checked":
                  s = p;
                  break;
                case "defaultChecked":
                  y = p;
                  break;
                case "value":
                  u = p;
                  break;
                case "defaultValue":
                  c = p;
                  break;
                case "children":
                case "dangerouslySetInnerHTML":
                  if (p != null)
                    throw Error(d(137, t));
                  break;
                default:
                  El(l, t, a, p, e, null);
              }
          }
        fo(
          l,
          u,
          c,
          s,
          y,
          i,
          n,
          !1
        );
        return;
      case "select":
        ul("invalid", l), a = i = u = null;
        for (n in e)
          if (e.hasOwnProperty(n) && (c = e[n], c != null))
            switch (n) {
              case "value":
                u = c;
                break;
              case "defaultValue":
                i = c;
                break;
              case "multiple":
                a = c;
              default:
                El(l, t, n, c, e, null);
            }
        t = u, e = i, l.multiple = !!a, t != null ? ja(l, !!a, t, !1) : e != null && ja(l, !!a, e, !0);
        return;
      case "textarea":
        ul("invalid", l), u = n = a = null;
        for (i in e)
          if (e.hasOwnProperty(i) && (c = e[i], c != null))
            switch (i) {
              case "value":
                a = c;
                break;
              case "defaultValue":
                n = c;
                break;
              case "children":
                u = c;
                break;
              case "dangerouslySetInnerHTML":
                if (c != null) throw Error(d(91));
                break;
              default:
                El(l, t, i, c, e, null);
            }
        oo(l, a, n, u);
        return;
      case "option":
        for (s in e)
          e.hasOwnProperty(s) && (a = e[s], a != null) && (s === "selected" ? l.selected = a && typeof a != "function" && typeof a != "symbol" : El(l, t, s, a, e, null));
        return;
      case "dialog":
        ul("beforetoggle", l), ul("toggle", l), ul("cancel", l), ul("close", l);
        break;
      case "iframe":
      case "object":
        ul("load", l);
        break;
      case "video":
      case "audio":
        for (a = 0; a < au.length; a++)
          ul(au[a], l);
        break;
      case "image":
        ul("error", l), ul("load", l);
        break;
      case "details":
        ul("toggle", l);
        break;
      case "embed":
      case "source":
      case "link":
        ul("error", l), ul("load", l);
      case "area":
      case "base":
      case "br":
      case "col":
      case "hr":
      case "keygen":
      case "meta":
      case "param":
      case "track":
      case "wbr":
      case "menuitem":
        for (y in e)
          if (e.hasOwnProperty(y) && (a = e[y], a != null))
            switch (y) {
              case "children":
              case "dangerouslySetInnerHTML":
                throw Error(d(137, t));
              default:
                El(l, t, y, a, e, null);
            }
        return;
      default:
        if (cc(t)) {
          for (p in e)
            e.hasOwnProperty(p) && (a = e[p], a !== void 0 && is(
              l,
              t,
              p,
              a,
              e,
              void 0
            ));
          return;
        }
    }
    for (c in e)
      e.hasOwnProperty(c) && (a = e[c], a != null && El(l, t, c, a, e, null));
  }
  var x0 = {};
  function A0(l, t, e, a) {
    switch (t) {
      case "div":
      case "span":
      case "svg":
      case "path":
      case "a":
      case "g":
      case "p":
      case "li":
        break;
      case "input":
        var n = null, u = null, i = null, c = null, s = null, y = null, p = null;
        for (b in e) {
          var E = e[b];
          if (e.hasOwnProperty(b) && E != null)
            switch (b) {
              case "checked":
                break;
              case "value":
                break;
              case "defaultValue":
                s = E;
              default:
                a.hasOwnProperty(b) || El(l, t, b, null, a, E);
            }
        }
        for (var v in a) {
          var b = a[v];
          if (E = e[v], a.hasOwnProperty(v) && (b != null || E != null))
            switch (v) {
              case "type":
                b !== E && (ml = !0), u = b;
                break;
              case "name":
                b !== E && (ml = !0), n = b;
                break;
              case "checked":
                b !== E && (ml = !0), y = b;
                break;
              case "defaultChecked":
                b !== E && (ml = !0), p = b;
                break;
              case "value":
                b !== E && (ml = !0), i = b;
                break;
              case "defaultValue":
                b !== E && (ml = !0), c = b;
                break;
              case "children":
              case "dangerouslySetInnerHTML":
                if (b != null)
                  throw Error(d(137, t));
                break;
              default:
                b !== E && El(
                  l,
                  t,
                  v,
                  b,
                  a,
                  E
                );
            }
        }
        uc(
          l,
          i,
          c,
          s,
          y,
          p,
          u,
          n
        );
        return;
      case "select":
        b = i = c = v = null;
        for (u in e)
          if (s = e[u], e.hasOwnProperty(u) && s != null)
            switch (u) {
              case "value":
                break;
              case "multiple":
                b = s;
              default:
                a.hasOwnProperty(u) || El(
                  l,
                  t,
                  u,
                  null,
                  a,
                  s
                );
            }
        for (n in a)
          if (u = a[n], s = e[n], a.hasOwnProperty(n) && (u != null || s != null))
            switch (n) {
              case "value":
                u !== s && (ml = !0), v = u;
                break;
              case "defaultValue":
                u !== s && (ml = !0), c = u;
                break;
              case "multiple":
                u !== s && (ml = !0), i = u;
              default:
                u !== s && El(
                  l,
                  t,
                  n,
                  u,
                  a,
                  s
                );
            }
        t = c, e = i, a = b, v != null ? ja(l, !!e, v, !1) : !!a != !!e && (t != null ? ja(l, !!e, t, !0) : ja(l, !!e, e ? [] : "", !1));
        return;
      case "textarea":
        b = v = null;
        for (c in e)
          if (n = e[c], e.hasOwnProperty(c) && n != null && !a.hasOwnProperty(c))
            switch (c) {
              case "value":
                break;
              case "children":
                break;
              default:
                El(l, t, c, null, a, n);
            }
        for (i in a)
          if (n = a[i], u = e[i], a.hasOwnProperty(i) && (n != null || u != null))
            switch (i) {
              case "value":
                n !== u && (ml = !0), v = n;
                break;
              case "defaultValue":
                n !== u && (ml = !0), b = n;
                break;
              case "children":
                break;
              case "dangerouslySetInnerHTML":
                if (n != null) throw Error(d(91));
                break;
              default:
                n !== u && El(l, t, i, n, a, u);
            }
        so(l, v, b);
        return;
      case "option":
        for (var j in e)
          v = e[j], e.hasOwnProperty(j) && v != null && !a.hasOwnProperty(j) && (j === "selected" ? l.selected = !1 : El(
            l,
            t,
            j,
            null,
            a,
            v
          ));
        for (s in a)
          v = a[s], b = e[s], a.hasOwnProperty(s) && v !== b && (v != null || b != null) && (s === "selected" ? (v !== b && (ml = !0), l.selected = v && typeof v != "function" && typeof v != "symbol") : El(
            l,
            t,
            s,
            v,
            a,
            b
          ));
        return;
      case "img":
      case "link":
      case "area":
      case "base":
      case "br":
      case "col":
      case "embed":
      case "hr":
      case "keygen":
      case "meta":
      case "param":
      case "source":
      case "track":
      case "wbr":
      case "menuitem":
        for (var Y in e)
          v = e[Y], e.hasOwnProperty(Y) && v != null && !a.hasOwnProperty(Y) && El(l, t, Y, null, a, v);
        for (y in a)
          if (v = a[y], b = e[y], a.hasOwnProperty(y) && v !== b && (v != null || b != null))
            switch (y) {
              case "children":
              case "dangerouslySetInnerHTML":
                if (v != null)
                  throw Error(d(137, t));
                break;
              default:
                El(
                  l,
                  t,
                  y,
                  v,
                  a,
                  b
                );
            }
        return;
      default:
        if (cc(t)) {
          for (var ll in e)
            v = e[ll], e.hasOwnProperty(ll) && v !== void 0 && !a.hasOwnProperty(ll) && is(
              l,
              t,
              ll,
              void 0,
              a,
              v
            );
          for (p in a)
            v = a[p], b = e[p], !a.hasOwnProperty(p) || v === b || v === void 0 && b === void 0 || is(
              l,
              t,
              p,
              v,
              a,
              b
            );
          return;
        }
    }
    for (var h in e)
      v = e[h], e.hasOwnProperty(h) && v != null && !a.hasOwnProperty(h) && El(l, t, h, null, a, v);
    for (E in a)
      v = a[E], b = e[E], !a.hasOwnProperty(E) || v === b || v == null && b == null || El(l, t, E, v, a, b);
  }
  function bm(l) {
    switch (l) {
      case "css":
      case "script":
      case "font":
      case "img":
      case "image":
      case "input":
      case "link":
        return !0;
      default:
        return !1;
    }
  }
  function j0() {
    if (typeof performance.getEntriesByType == "function") {
      for (var l = 0, t = 0, e = performance.getEntriesByType("resource"), a = 0; a < e.length; a++) {
        var n = e[a], u = n.transferSize, i = n.initiatorType, c = n.duration;
        if (u && c && bm(i)) {
          for (i = 0, c = n.responseEnd, a += 1; a < e.length; a++) {
            var s = e[a], y = s.startTime;
            if (y > c) break;
            var p = s.transferSize, E = s.initiatorType;
            p && bm(E) && (s = s.responseEnd, i += p * (s < c ? 1 : (c - y) / (s - y)));
          }
          if (--a, t += 8 * (u + i) / (n.duration / 1e3), l++, 10 < l) break;
        }
      }
      if (0 < l) return t / l / 1e6;
    }
    return navigator.connection && (l = navigator.connection.downlink, typeof l == "number") ? l : 5;
  }
  var cs = null, fs = null;
  function uu(l) {
    return l.nodeType === 9 ? l : l.ownerDocument;
  }
  function pm(l) {
    switch (l) {
      case "http://www.w3.org/2000/svg":
        return 1;
      case "http://www.w3.org/1998/Math/MathML":
        return 2;
      default:
        return 0;
    }
  }
  function Tm(l, t) {
    if (l === 0)
      switch (t) {
        case "svg":
          return 1;
        case "math":
          return 2;
        default:
          return 0;
      }
    return l === 1 && t === "foreignObject" ? 0 : l;
  }
  function Em(l, t, e, a) {
    return e = uu(
      e
    ).createElement(l), e[lt] = a, e[mt] = t, ut(e, l, t), $l(e), e;
  }
  function ss(l, t) {
    return l === "textarea" || l === "noscript" || typeof t.children == "string" || typeof t.children == "number" || typeof t.children == "bigint" || typeof t.dangerouslySetInnerHTML == "object" && t.dangerouslySetInnerHTML !== null && t.dangerouslySetInnerHTML.__html != null;
  }
  var os = null;
  function C0() {
    var l = window.event;
    return l && l.type === "popstate" ? l === os ? !1 : (os = l, !0) : (os = null, !1);
  }
  var rs = typeof setTimeout == "function" ? setTimeout : void 0, D0 = typeof clearTimeout == "function" ? clearTimeout : void 0, Nm = typeof Promise == "function" ? Promise : void 0, _m = typeof requestAnimationFrame == "function" ? requestAnimationFrame : rs, R0 = typeof queueMicrotask == "function" ? queueMicrotask : typeof Nm < "u" ? function(l) {
    return Nm.resolve(null).then(l).catch(M0);
  } : rs;
  function M0(l) {
    setTimeout(function() {
      throw l;
    });
  }
  function Je(l) {
    return l === "head";
  }
  function zm(l, t) {
    var e = t, a = 0;
    do {
      var n = e.nextSibling;
      if (l.removeChild(e), n && n.nodeType === 8)
        if (e = n.data, e === "/$" || e === "/&") {
          if (a === 0) {
            l.removeChild(n), vn(t);
            return;
          }
          a--;
        } else if (e === "$" || e === "$?" || e === "$~" || e === "$!" || e === "&")
          a++;
        else if (e === "html")
          bs(
            l.ownerDocument.documentElement
          );
        else if (e === "head") {
          e = l.ownerDocument.head, bs(e);
          for (var u = e.firstChild; u; ) {
            var i = u.nextSibling, c = u.nodeName;
            u[Nn] || c === "SCRIPT" || c === "STYLE" || c === "LINK" && u.rel.toLowerCase() === "stylesheet" || e.removeChild(u), u = i;
          }
        } else
          e === "body" && bs(l.ownerDocument.body);
      e = n;
    } while (e);
    vn(t);
  }
  function Om(l, t) {
    var e = l;
    l = 0;
    do {
      var a = e.nextSibling;
      if (e.nodeType === 1 ? t ? (e._stashedDisplay = e.style.display, e.style.display = "none") : (e.style.display = e._stashedDisplay || "", e.getAttribute("style") === "" && e.removeAttribute("style")) : e.nodeType === 3 && (t ? (e._stashedText = e.nodeValue, e.nodeValue = "") : e.nodeValue = e._stashedText || ""), a && a.nodeType === 8)
        if (e = a.data, e === "/$") {
          if (l === 0) break;
          l--;
        } else
          e !== "$" && e !== "$?" && e !== "$~" && e !== "$!" || l++;
      e = a;
    } while (e);
  }
  function xm(l, t, e) {
    if (t = CSS.escape(t) !== t ? "r-" + btoa(t).replace(/=/g, "") : t, l.style.viewTransitionName = t, e != null && (l.style.viewTransitionClass = e), e = getComputedStyle(l), e.display === "inline") {
      if (t = l.getClientRects(), t.length === 1) var a = 1;
      else
        for (var n = a = 0; n < t.length; n++) {
          var u = t[n];
          0 < u.width && 0 < u.height && a++;
        }
      a === 1 && (l = l.style, l.display = t.length === 1 ? "inline-block" : "block", l.marginTop = "-" + e.paddingTop, l.marginBottom = "-" + e.paddingBottom);
    }
  }
  function Am(l, t) {
    l = l.style, t = t.style;
    var e = t != null ? t.hasOwnProperty("viewTransitionName") ? t.viewTransitionName : t.hasOwnProperty("view-transition-name") ? t["view-transition-name"] : null : null;
    l.viewTransitionName = e == null || typeof e == "boolean" ? "" : ("" + e).trim(), e = t != null ? t.hasOwnProperty("viewTransitionClass") ? t.viewTransitionClass : t.hasOwnProperty("view-transition-class") ? t["view-transition-class"] : null : null, l.viewTransitionClass = e == null || typeof e == "boolean" ? "" : ("" + e).trim(), l.display === "inline-block" && (t == null ? l.display = l.margin = "" : (e = t.display, l.display = e == null || typeof e == "boolean" ? "" : e, e = t.margin, e != null ? l.margin = e : (e = t.hasOwnProperty("marginTop") ? t.marginTop : t["margin-top"], l.marginTop = e == null || typeof e == "boolean" ? "" : e, t = t.hasOwnProperty("marginBottom") ? t.marginBottom : t["margin-bottom"], l.marginBottom = t == null || typeof t == "boolean" ? "" : t)));
  }
  function U0(l, t, e) {
    return e = e.ownerDocument.defaultView, {
      rect: l,
      abs: t.position === "absolute" || t.position === "fixed",
      clip: t.clipPath !== "none" || t.overflow !== "visible" || t.filter !== "none" || t.mask !== "none" || t.mask !== "none" || t.borderRadius !== "0px",
      view: 0 <= l.bottom && 0 <= l.right && l.top <= e.innerHeight && l.left <= e.innerWidth
    };
  }
  function ds(l) {
    var t = l.getBoundingClientRect(), e = getComputedStyle(l);
    return U0(t, e, l);
  }
  function H0(l) {
    return l.documentElement.clientHeight;
  }
  function q0(l) {
    this.addEventListener("load", l), this.addEventListener("error", l);
  }
  function B0(l, t, e, a, n, u, i, c, s) {
    var y = t.nodeType === 9 ? t : t.ownerDocument;
    try {
      var p = y.startViewTransition({
        update: function() {
          var v = y.defaultView, b = v.navigation && v.navigation.transition, j = y.fonts.status;
          a();
          var Y = [];
          if (j === "loaded" && (H0(y), y.fonts.status === "loading" && Y.push(y.fonts.ready)), j = Y.length, l !== null)
            for (var ll = l.suspenseyImages, h = 0, r = 0; r < ll.length; r++) {
              var S = ll[r];
              if (!S.complete) {
                var T = S.getBoundingClientRect();
                if (0 < T.bottom && 0 < T.right && T.top < v.innerHeight && T.left < v.innerWidth) {
                  if (h += km(S), h > Bi) {
                    Y.length = j;
                    break;
                  }
                  S = new Promise(
                    q0.bind(S)
                  ), Y.push(S);
                }
              }
            }
          if (0 < Y.length)
            return v = Promise.race([
              Promise.all(Y),
              new Promise(function(H) {
                return setTimeout(H, 500);
              })
            ]).then(n, n), (b ? Promise.allSettled([b.finished, v]) : v).then(u, u);
          if (n(), b)
            return b.finished.then(
              u,
              u
            );
          u();
        },
        types: e
      });
      y.__reactViewTransition = p;
      var E = [];
      return p.ready.then(
        function() {
          for (var v = y.documentElement.getAnimations({
            subtree: !0
          }), b = 0; b < v.length; b++) {
            var j = v[b], Y = j.effect, ll = Y.pseudoElement;
            if (ll != null && ll.startsWith("::view-transition")) {
              E.push(j), j = Y.getKeyframes();
              for (var h = ll = void 0, r = !0, S = 0; S < j.length; S++) {
                var T = j[S], H = T.width;
                if (ll === void 0) ll = H;
                else if (ll !== H) {
                  r = !1;
                  break;
                }
                if (H = T.height, h === void 0) h = H;
                else if (h !== H) {
                  r = !1;
                  break;
                }
                delete T.width, delete T.height, T.transform === "none" && delete T.transform;
              }
              r && ll !== void 0 && h !== void 0 && (Y.setKeyframes(j), r = getComputedStyle(
                Y.target,
                Y.pseudoElement
              ), r.width !== ll || r.height !== h) && (r = j[0], r.width = ll, r.height = h, r = j[j.length - 1], r.width = ll, r.height = h, Y.setKeyframes(j));
            }
          }
          i();
        },
        function(v) {
          y.__reactViewTransition === p && (y.__reactViewTransition = null);
          try {
            typeof v == "object" && v !== null && v.name === "InvalidStateError" && (v.message === "View transition was skipped because document visibility state is hidden." || v.message === "Skipping view transition because document visibility state has become hidden." || v.message === "Skipping view transition because viewport size changed." || v.message === "Transition was aborted because of invalid state") && (v = null), v !== null && s(v);
          } finally {
            a(), n(), i();
          }
        }
      ), p.finished.finally(function() {
        for (var v = 0; v < E.length; v++)
          E[v].cancel();
        y.__reactViewTransition === p && (y.__reactViewTransition = null), c();
      }), p;
    } catch {
      return a(), n(), i(), null;
    }
  }
  function Ea(l, t) {
    this._scope = document.documentElement, this._selector = "::view-transition-" + l + "(" + t + ")";
  }
  Ea.prototype.animate = function(l, t) {
    return t = typeof t == "number" ? { duration: t } : I({}, t), t.pseudoElement = this._selector, this._scope.animate(l, t);
  }, Ea.prototype.getAnimations = function() {
    for (var l = this._scope, t = this._selector, e = l.getAnimations({ subtree: !0 }), a = [], n = 0; n < e.length; n++) {
      var u = e[n].effect;
      u !== null && u.target === l && u.pseudoElement === t && a.push(e[n]);
    }
    return a;
  }, Ea.prototype.getComputedStyle = function() {
    return getComputedStyle(this._scope, this._selector);
  };
  function jm(l) {
    return {
      name: l,
      group: new Ea("group", l),
      imagePair: new Ea("image-pair", l),
      old: new Ea("old", l),
      new: new Ea("new", l)
    };
  }
  function Dt(l) {
    this._fragmentFiber = l, this._observers = this._eventListeners = null;
  }
  Dt.prototype.addEventListener = function(l, t, e) {
    var a = null, n = null;
    if (!(e != null && typeof e != "boolean" && (a = e.signal || null, a !== null && a.aborted))) {
      this._eventListeners === null && (this._eventListeners = []);
      var u = this._eventListeners;
      if (Dm(u, l, t, e) === -1) {
        var i = this, c = t;
        e != null && typeof e != "boolean" && e.once === !0 && (c = function(s) {
          i.removeEventListener(
            l,
            t,
            e
          ), typeof t == "function" ? t.call(this, s) : t.handleEvent(s);
        }), a !== null && (n = i.removeEventListener.bind(
          i,
          l,
          t,
          e
        ), a.addEventListener("abort", n, { once: !0 }), n = a.removeEventListener.bind(a, "abort", n)), a = fn(e), u.push({
          type: l,
          listener: t,
          optionsOrUseCapture: e,
          attachedListener: c,
          cleanup: n
        }), g(
          this._fragmentFiber.child,
          !1,
          Y0,
          l,
          c,
          a
        );
      }
      this._eventListeners = u;
    }
  };
  function Y0(l, t, e, a) {
    return tl(l).addEventListener(
      t,
      e,
      a
    ), !1;
  }
  Dt.prototype.removeEventListener = function(l, t, e) {
    var a = this._eventListeners;
    if (a !== null && (t = Dm(
      a,
      l,
      t,
      e
    ), t !== -1)) {
      var n = a[t];
      e = n.attachedListener;
      var u = n.cleanup;
      n = fn(n.optionsOrUseCapture), g(
        this._fragmentFiber.child,
        !1,
        G0,
        l,
        e,
        n
      ), a.splice(t, 1), u !== null && u();
    }
  };
  function G0(l, t, e, a) {
    return tl(l).removeEventListener(
      t,
      e,
      a
    ), !1;
  }
  function fn(l) {
    return l != null && typeof l != "boolean" && (l.once === !0 || l.signal instanceof AbortSignal) ? { capture: l.capture, passive: l.passive } : l;
  }
  function Cm(l) {
    return l == null ? "c=0" : typeof l == "boolean" ? "c=" + (l ? "1" : "0") : "c=" + (l.capture ? "1" : "0");
  }
  function Dm(l, t, e, a) {
    if (l.length === 0) return -1;
    a = Cm(a);
    for (var n = 0; n < l.length; n++) {
      var u = l[n];
      if (u.type === t && u.listener === e && Cm(u.optionsOrUseCapture) === a)
        return n;
    }
    return -1;
  }
  Dt.prototype.dispatchEvent = function(l) {
    var t = M(
      this._fragmentFiber
    );
    if (t === null) return !0;
    t = tl(t);
    var e = this._eventListeners;
    if (e !== null && 0 < e.length || !l.bubbles) {
      var a = t.nodeType === 9 ? t.createComment("") : document.createTextNode("");
      if (e)
        for (var n = 0; n < e.length; n++) {
          var u = e[n];
          a.addEventListener(
            u.type,
            u.attachedListener,
            fn(u.optionsOrUseCapture)
          );
        }
      if (t.appendChild(a), l = a.dispatchEvent(l), e)
        for (n = 0; n < e.length; n++)
          u = e[n], a.removeEventListener(
            u.type,
            u.attachedListener,
            fn(u.optionsOrUseCapture)
          );
      return t.removeChild(a), l;
    }
    return t.dispatchEvent(l);
  }, Dt.prototype.focus = function(l) {
    g(
      this._fragmentFiber.child,
      !0,
      Rm,
      l,
      void 0,
      void 0
    );
  };
  function Rm(l, t) {
    return l.tag === 6 ? !1 : (l = tl(l), W0(l, t));
  }
  Dt.prototype.focusLast = function(l) {
    var t = [];
    g(
      this._fragmentFiber.child,
      !0,
      ms,
      t,
      void 0,
      void 0
    );
    for (var e = t.length - 1; 0 <= e && !Rm(t[e], l); e--) ;
  };
  function ms(l, t) {
    return t.push(l), !1;
  }
  Dt.prototype.blur = function() {
    var l = M(
      this._fragmentFiber
    );
    l !== null && (l = tl(l), l = uu(l).activeElement, l !== null && g(
      this._fragmentFiber.child,
      !1,
      w0,
      l,
      void 0,
      void 0
    ));
  };
  function w0(l, t) {
    return l.tag === 6 ? !1 : (l = tl(l), l === t || l.contains(t) ? (t.blur(), !0) : !1);
  }
  Dt.prototype.observeUsing = function(l) {
    this._observers === null && (this._observers = /* @__PURE__ */ new Set()), this._observers.add(l), g(
      this._fragmentFiber.child,
      !1,
      X0,
      l,
      void 0,
      void 0
    );
  };
  function X0(l, t) {
    return l.tag === 6 || (l = tl(l), t.observe(l)), !1;
  }
  Dt.prototype.unobserveUsing = function(l) {
    var t = this._observers;
    if (t !== null && t.has(l)) {
      t.delete(l), g(
        this._fragmentFiber.child,
        !1,
        Q0,
        l,
        void 0,
        void 0
      );
      for (var e = t = 0; e < Jt.length; e++) {
        var a = Jt[e];
        a.fragmentInstance === this && a.observer === l ? l.unobserve(a.instance) : Jt[t++] = a;
      }
      Jt.length = t;
    }
  };
  function Q0(l, t) {
    return l.tag === 6 || (l = tl(l), t.unobserve(l)), !1;
  }
  var Jt = [], vs = !1;
  function V0(l, t, e) {
    Jt.push({
      fragmentInstance: l,
      observer: t,
      instance: e
    }), vs || (vs = !0, I0(function() {
      vs = !1;
      var a = Jt;
      Jt = [];
      for (var n = 0; n < a.length; n++) {
        var u = a[n];
        u.observer.unobserve(u.instance);
      }
    }));
  }
  Dt.prototype.getClientRects = function() {
    var l = [];
    return g(
      this._fragmentFiber.child,
      !1,
      Z0,
      l,
      void 0,
      void 0
    ), l;
  };
  function Z0(l, t) {
    if (l.tag === 6) {
      l = l.stateNode;
      var e = l.ownerDocument.createRange();
      e.selectNodeContents(l), t.push.apply(t, e.getClientRects());
    } else
      l = tl(l), t.push.apply(t, l.getClientRects());
    return !1;
  }
  Dt.prototype.getRootNode = function(l) {
    var t = M(
      this._fragmentFiber
    );
    return t === null ? this : tl(t).getRootNode(l);
  }, Dt.prototype.compareDocumentPosition = function(l) {
    var t = M(
      this._fragmentFiber
    );
    if (t === null) return Node.DOCUMENT_POSITION_DISCONNECTED;
    var e = [];
    g(
      this._fragmentFiber.child,
      !1,
      ms,
      e,
      void 0,
      void 0
    );
    var a = tl(t);
    if (e.length === 0) {
      if (e = a, B(this._fragmentFiber)) {
        l: {
          for (t = this._fragmentFiber.return; t !== null; ) {
            if (t.tag === 4) {
              t = t.stateNode.containerInfo;
              break l;
            }
            if (t.tag === 3 || t.tag === 5 || t.tag === 27)
              break;
            t = t.return;
          }
          t = null;
        }
        t != null && (e = t);
      }
      t = this._fragmentFiber;
      var n = a = e.compareDocumentPosition(l);
      return e === l ? n = Node.DOCUMENT_POSITION_CONTAINS : a & Node.DOCUMENT_POSITION_CONTAINED_BY && (e = sl(t)[1], e === null ? n = Node.DOCUMENT_POSITION_PRECEDING : (l = tl(e).compareDocumentPosition(
        l
      ), n = l === 0 || l & Node.DOCUMENT_POSITION_FOLLOWING ? Node.DOCUMENT_POSITION_FOLLOWING : Node.DOCUMENT_POSITION_PRECEDING)), n |= Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC;
    }
    t = tl(e[0]), n = tl(e[e.length - 1]);
    var u = B(this._fragmentFiber) ? t.parentElement : a;
    if (u == null)
      return Node.DOCUMENT_POSITION_DISCONNECTED;
    a = u.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_CONTAINED_BY, u = u.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_CONTAINED_BY;
    var i = t.compareDocumentPosition(l), c = n.compareDocumentPosition(l), s = i & Node.DOCUMENT_POSITION_CONTAINED_BY || c & Node.DOCUMENT_POSITION_CONTAINED_BY;
    return c = a && u && i & Node.DOCUMENT_POSITION_FOLLOWING && c & Node.DOCUMENT_POSITION_PRECEDING, t = a && t === l || u && n === l || s || c ? Node.DOCUMENT_POSITION_CONTAINED_BY : !a && t === l || !u && n === l ? Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC : i, t & Node.DOCUMENT_POSITION_DISCONNECTED || t & Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC || L0(
      t,
      this._fragmentFiber,
      e[0],
      e[e.length - 1],
      l
    ) ? t : Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC;
  };
  function L0(l, t, e, a, n) {
    var u = ta(n);
    if (l & Node.DOCUMENT_POSITION_CONTAINED_BY) {
      if (e = !!u)
        l: {
          for (; u !== null; ) {
            if (u.tag === 7 && (u === t || u.alternate === t)) {
              e = !0;
              break l;
            }
            u = u.return;
          }
          e = !1;
        }
      return e;
    }
    if (l & Node.DOCUMENT_POSITION_CONTAINS) {
      if (u === null)
        return u = n.ownerDocument, n === u || n === u.documentElement || n === u.body;
      l: {
        for (u = t, t = M(t); u !== null; ) {
          if (!(u.tag !== 5 && u.tag !== 3 && u.tag !== 27 || u !== t && u.alternate !== t)) {
            u = !0;
            break l;
          }
          u = u.return;
        }
        u = !1;
      }
      return u;
    }
    return l & Node.DOCUMENT_POSITION_PRECEDING ? ((t = !!u) && !(t = u === e) && (t = Zl(
      e,
      u,
      Nl
    ), t === null ? t = !1 : (g(
      t,
      !0,
      ct,
      u,
      e
    ), u = Rl, Rl = null, t = u !== null)), t) : l & Node.DOCUMENT_POSITION_FOLLOWING ? ((t = !!u) && !(t = u === a) && (t = Zl(
      a,
      u,
      Nl
    ), t === null ? t = !1 : (g(
      t,
      !0,
      N,
      u,
      a
    ), u = Rl, Ol = Rl = null, t = u !== null)), t) : !1;
  }
  function Mm(l, t) {
    var e = l.ownerDocument.createRange();
    e.selectNodeContents(l), l = e.getBoundingClientRect(), window.scrollTo(
      window.scrollX + l.left,
      t ? window.scrollY + l.top : window.scrollY + l.bottom - window.innerHeight
    );
  }
  Dt.prototype.scrollIntoView = function(l) {
    if (typeof l == "object") throw Error(d(566));
    var t = [];
    g(
      this._fragmentFiber.child,
      !1,
      ms,
      t,
      void 0,
      void 0
    );
    var e = l !== !1;
    if (t.length === 0) {
      var a = sl(
        this._fragmentFiber
      );
      if (a = e ? a[1] || a[0] || M(this._fragmentFiber) : a[0] || a[1], a === null) return;
      if (a.tag === 6) {
        l = tl(a), Mm(l, e);
        return;
      }
      if (a = tl(a), a.nodeType !== 9) {
        if (a.nodeType === 11) {
          e = "host" in a ? a.host : null, e !== null && e.scrollIntoView(l);
          return;
        }
        a.scrollIntoView(l);
      }
    }
    for (a = e ? t.length - 1 : 0; a !== (e ? -1 : t.length); ) {
      var n = t[a];
      n.tag === 6 ? (n = tl(n), Mm(n, e)) : tl(n).scrollIntoView(l), a += e ? -1 : 1;
    }
  };
  function K0(l, t) {
    return l = tl(l), Um(l, t), !1;
  }
  function Um(l, t) {
    l.reactFragments == null && (l.reactFragments = /* @__PURE__ */ new Set()), l.reactFragments.add(t);
  }
  function Hm(l, t) {
    var e = t._eventListeners;
    if (e !== null)
      for (var a = 0; a < e.length; a++) {
        var n = e[a];
        l.addEventListener(
          n.type,
          n.attachedListener,
          fn(n.optionsOrUseCapture)
        );
      }
    l.nodeType !== 3 && (e = t._observers, e !== null && e.forEach(function(u) {
      for (var i = 0, c = 0; c < Jt.length; c++) {
        var s = Jt[c];
        (s.fragmentInstance !== t || s.observer !== u || s.instance !== l) && (Jt[i++] = s);
      }
      Jt.length = i, u.observe(l);
    }), Um(l, t));
  }
  function J0(l, t) {
    var e = t._eventListeners;
    if (e !== null)
      for (var a = 0; a < e.length; a++) {
        var n = e[a];
        l.removeEventListener(
          n.type,
          n.attachedListener,
          fn(n.optionsOrUseCapture)
        );
      }
    l.nodeType !== 3 && (e = t._observers, e !== null && e.forEach(function(u) {
      typeof u.rootMargin == "string" ? V0(
        t,
        u,
        l
      ) : u.unobserve(l);
    }), l.reactFragments != null && l.reactFragments.delete(t));
  }
  function hs(l) {
    var t = l.firstChild;
    for (t && t.nodeType === 10 && (t = t.nextSibling); t; ) {
      var e = t;
      switch (t = t.nextSibling, e.nodeName) {
        case "HTML":
        case "HEAD":
        case "BODY":
          hs(e), zu(e);
          continue;
        case "SCRIPT":
        case "STYLE":
          continue;
        case "LINK":
          if (e.rel.toLowerCase() === "stylesheet") continue;
      }
      l.removeChild(e);
    }
  }
  function $0(l, t, e, a) {
    for (; l.nodeType === 1; ) {
      var n = e;
      if (l.nodeName.toLowerCase() !== t.toLowerCase()) {
        if (!a && (l.nodeName !== "INPUT" || l.type !== "hidden"))
          break;
      } else if (a) {
        if (!l[Nn])
          switch (t) {
            case "meta":
              if (!l.hasAttribute("itemprop")) break;
              return l;
            case "link":
              if (u = l.getAttribute("rel"), u === "stylesheet" && l.hasAttribute("data-precedence"))
                break;
              if (u !== n.rel || l.getAttribute("href") !== (n.href == null || n.href === "" ? null : n.href) || l.getAttribute("crossorigin") !== (n.crossOrigin == null ? null : n.crossOrigin) || l.getAttribute("title") !== (n.title == null ? null : n.title))
                break;
              return l;
            case "style":
              if (l.hasAttribute("data-precedence")) break;
              return l;
            case "script":
              if (u = l.getAttribute("src"), (u !== (n.src == null ? null : n.src) || l.getAttribute("type") !== (n.type == null ? null : n.type) || l.getAttribute("crossorigin") !== (n.crossOrigin == null ? null : n.crossOrigin)) && u && l.hasAttribute("async") && !l.hasAttribute("itemprop"))
                break;
              return l;
            default:
              return l;
          }
      } else if (t === "input" && l.type === "hidden") {
        var u = n.name == null ? null : "" + n.name;
        if (n.type === "hidden" && l.getAttribute("name") === u)
          return l;
      } else return l;
      if (l = Gt(l.nextSibling), l === null) break;
    }
    return null;
  }
  function k0(l, t, e) {
    if (t === "") return null;
    for (; l.nodeType !== 3; )
      if ((l.nodeType !== 1 || l.nodeName !== "INPUT" || l.type !== "hidden") && !e || (l = Gt(l.nextSibling), l === null)) return null;
    return l;
  }
  function qm(l, t) {
    for (; l.nodeType !== 8; )
      if ((l.nodeType !== 1 || l.nodeName !== "INPUT" || l.type !== "hidden") && !t || (l = Gt(l.nextSibling), l === null)) return null;
    return l;
  }
  function ys(l) {
    return l.data === "$?" || l.data === "$~";
  }
  function gs(l) {
    return l.data === "$!" || l.data === "$?" && l.ownerDocument.readyState !== "loading";
  }
  function F0(l, t) {
    var e = l.ownerDocument;
    if (l.data === "$~") l._reactRetry = t;
    else if (l.data !== "$?" || e.readyState !== "loading")
      t();
    else {
      var a = function() {
        t(), e.removeEventListener("DOMContentLoaded", a);
      };
      e.addEventListener("DOMContentLoaded", a), l._reactRetry = a;
    }
  }
  function Gt(l) {
    for (; l != null; l = l.nextSibling) {
      var t = l.nodeType;
      if (t === 1 || t === 3) break;
      if (t === 8) {
        if (t = l.data, t === "$" || t === "$!" || t === "$?" || t === "$~" || t === "&" || t === "F!" || t === "F")
          break;
        if (t === "/$" || t === "/&") return null;
      }
    }
    return l;
  }
  var Ss = null;
  function Bm(l) {
    l = l.nextSibling;
    for (var t = 0; l; ) {
      if (l.nodeType === 8) {
        var e = l.data;
        if (e === "/$" || e === "/&") {
          if (t === 0)
            return Gt(l.nextSibling);
          t--;
        } else
          e !== "$" && e !== "$!" && e !== "$?" && e !== "$~" && e !== "&" || t++;
      }
      l = l.nextSibling;
    }
    return null;
  }
  function Ym(l) {
    l = l.previousSibling;
    for (var t = 0; l; ) {
      if (l.nodeType === 8) {
        var e = l.data;
        if (e === "$" || e === "$!" || e === "$?" || e === "$~" || e === "&") {
          if (t === 0) return l;
          t--;
        } else e !== "/$" && e !== "/&" || t++;
      }
      l = l.previousSibling;
    }
    return null;
  }
  function W0(l, t) {
    function e() {
      a = !0;
    }
    if (l.ownerDocument.activeElement === l) return !0;
    var a = !1;
    try {
      l.ownerDocument.addEventListener("focus", e, !0), (l.focus || HTMLElement.prototype.focus).call(l, t);
    } finally {
      l.ownerDocument.removeEventListener("focus", e, !0);
    }
    return a;
  }
  function I0(l) {
    _m(function() {
      _m(function(t) {
        return l(t);
      });
    });
  }
  function Gm(l, t, e) {
    switch (t = uu(e), l) {
      case "html":
        if (l = t.documentElement, !l) throw Error(d(452));
        return l;
      case "head":
        if (l = t.head, !l) throw Error(d(453));
        return l;
      case "body":
        if (l = t.body, !l) throw Error(d(454));
        return l;
      default:
        throw Error(d(451));
    }
  }
  function wm(l, t, e) {
    for (var a in e) {
      var n = e[a];
      e.hasOwnProperty(a) && n != null && El(l, t, a, null, x0, n);
    }
    e.dangerouslySetInnerHTML != null && (l.textContent = ""), l.onclick === Ft && (l.onclick = null), zu(l);
  }
  function bs(l) {
    for (var t = l.attributes; t.length; )
      l.removeAttributeNode(t[0]);
    zu(l);
  }
  var wt = /* @__PURE__ */ new Map(), Xm = /* @__PURE__ */ new Set();
  function iu(l) {
    if (typeof l.getRootNode == "function") {
      var t = l.getRootNode();
      if (t.nodeType === 9 || t.nodeType === 11) return t;
    }
    return l.nodeType === 9 ? l : l.ownerDocument;
  }
  var Ee = F.d;
  F.d = {
    f: P0,
    r: ly,
    D: ty,
    C: ey,
    L: ay,
    m: ny,
    X: iy,
    S: uy,
    M: cy
  };
  function P0() {
    var l = Ee.f(), t = Ai();
    return l || t;
  }
  function ly(l) {
    var t = Oa(l);
    t !== null && t.tag === 5 && t.type === "form" ? Vr(t) : Ee.r(l);
  }
  var sn = typeof document > "u" ? null : document;
  function Qm(l, t, e) {
    var a = sn;
    if (a && typeof t == "string" && t) {
      var n = Rt(t);
      n = 'link[rel="' + l + '"][href="' + n + '"]', typeof e == "string" && (n += '[crossorigin="' + e + '"]'), Xm.has(n) || (Xm.add(n), l = { rel: l, crossOrigin: e, href: t }, a.querySelector(n) === null && (t = a.createElement("link"), ut(t, "link", l), $l(t), a.head.appendChild(t)));
    }
  }
  function ty(l) {
    Ee.D(l), Qm("dns-prefetch", l, null);
  }
  function ey(l, t) {
    Ee.C(l, t), Qm("preconnect", l, t);
  }
  function ay(l, t, e) {
    Ee.L(l, t, e);
    var a = sn;
    if (a && l && t) {
      var n = 'link[rel="preload"][as="' + Rt(t) + '"]';
      t === "image" && e && e.imageSrcSet ? (n += '[imagesrcset="' + Rt(
        e.imageSrcSet
      ) + '"]', typeof e.imageSizes == "string" && (n += '[imagesizes="' + Rt(
        e.imageSizes
      ) + '"]')) : n += '[href="' + Rt(l) + '"]';
      var u = n;
      switch (t) {
        case "style":
          u = on(l);
          break;
        case "script":
          u = rn(l);
      }
      if (!(wt.has(u) || (l = I(
        {
          rel: "preload",
          href: t === "image" && e && e.imageSrcSet ? void 0 : l,
          as: t
        },
        e
      ), wt.set(u, l), a.querySelector(n) !== null || t === "style" && a.querySelector(cu(u)) || t === "script" && a.querySelector(fu(u))))) {
        var i = a.createElement("link");
        ut(i, "link", l), t === "style" && (i[_u] = !0, i.onload = i.onerror = function() {
          lo(i);
        }), $l(i), a.head.appendChild(i);
      }
    }
  }
  function ny(l, t) {
    Ee.m(l, t);
    var e = sn;
    if (e && l) {
      var a = t && typeof t.as == "string" ? t.as : "script", n = 'link[rel="modulepreload"][as="' + Rt(a) + '"][href="' + Rt(l) + '"]', u = n;
      switch (a) {
        case "audioworklet":
        case "paintworklet":
        case "serviceworker":
        case "sharedworker":
        case "worker":
        case "script":
          u = rn(l);
      }
      if (!wt.has(u) && (l = I({ rel: "modulepreload", href: l }, t), wt.set(u, l), e.querySelector(n) === null)) {
        switch (a) {
          case "audioworklet":
          case "paintworklet":
          case "serviceworker":
          case "sharedworker":
          case "worker":
          case "script":
            if (e.querySelector(fu(u)))
              return;
        }
        a = e.createElement("link"), ut(a, "link", l), $l(a), e.head.appendChild(a);
      }
    }
  }
  function uy(l, t, e) {
    Ee.S(l, t, e);
    var a = sn;
    if (a && l) {
      var n = xa(a).hoistableStyles, u = on(l);
      t = t || "default";
      var i = n.get(u);
      if (!i) {
        var c = { loading: 0, preload: null };
        if (i = a.querySelector(
          cu(u)
        ))
          c.loading = 5;
        else {
          l = I(
            { rel: "stylesheet", href: l, "data-precedence": t },
            e
          ), (e = wt.get(u)) && ps(l, e);
          var s = i = a.createElement("link");
          $l(s), ut(s, "link", l), s._p = new Promise(function(y, p) {
            s.onload = y, s.onerror = p;
          }), s.addEventListener("load", function() {
            c.loading |= 1;
          }), s.addEventListener("error", function() {
            c.loading |= 2;
          }), c.loading |= 4, Hi(i, t, a);
        }
        i = {
          type: "stylesheet",
          instance: i,
          count: 1,
          state: c
        }, n.set(u, i);
      }
    }
  }
  function iy(l, t) {
    Ee.X(l, t);
    var e = sn;
    if (e && l) {
      var a = xa(e).hoistableScripts, n = rn(l), u = a.get(n);
      u || (u = e.querySelector(fu(n)), u || (l = I({ src: l, async: !0 }, t), (t = wt.get(n)) && Ts(l, t), u = e.createElement("script"), $l(u), ut(u, "link", l), e.head.appendChild(u)), u = {
        type: "script",
        instance: u,
        count: 1,
        state: null
      }, a.set(n, u));
    }
  }
  function cy(l, t) {
    Ee.M(l, t);
    var e = sn;
    if (e && l) {
      var a = xa(e).hoistableScripts, n = rn(l), u = a.get(n);
      u || (u = e.querySelector(fu(n)), u || (l = I({ src: l, async: !0, type: "module" }, t), (t = wt.get(n)) && Ts(l, t), u = e.createElement("script"), $l(u), ut(u, "link", l), e.head.appendChild(u)), u = {
        type: "script",
        instance: u,
        count: 1,
        state: null
      }, a.set(n, u));
    }
  }
  function Vm(l, t, e, a) {
    var n = (n = _e.current) ? iu(n) : null;
    if (!n) throw Error(d(446));
    switch (l) {
      case "meta":
      case "title":
        return null;
      case "style":
        return typeof e.precedence == "string" && typeof e.href == "string" ? (e = on(e.href), t = xa(
          n
        ).hoistableStyles, a = t.get(e), a || (a = {
          type: "style",
          instance: null,
          count: 0,
          state: null
        }, t.set(e, a)), a) : { type: "void", instance: null, count: 0, state: null };
      case "link":
        if (e.rel === "stylesheet" && typeof e.href == "string" && typeof e.precedence == "string") {
          l = on(e.href);
          var u = xa(
            n
          ).hoistableStyles, i = u.get(l);
          if (i || (n = n.ownerDocument || n, i = {
            type: "stylesheet",
            instance: null,
            count: 0,
            state: { loading: 0, preload: null }
          }, u.set(l, i), (u = n.querySelector(
            cu(l)
          )) ? u._p || (i.instance = u, i.state.loading = 5) : (u = wt.get(l), u || (u = {
            rel: "preload",
            as: "style",
            href: e.href,
            crossOrigin: e.crossOrigin,
            integrity: e.integrity,
            media: e.media,
            hrefLang: e.hrefLang,
            referrerPolicy: e.referrerPolicy
          }, wt.set(l, u)), fy(
            n,
            l,
            u,
            i.state
          ))), t && a === null)
            throw Error(d(528, ""));
          return i;
        }
        if (t && a !== null)
          throw Error(d(529, ""));
        return null;
      case "script":
        return t = e.async, e = e.src, typeof e == "string" && t && typeof t != "function" && typeof t != "symbol" ? (e = rn(e), t = xa(
          n
        ).hoistableScripts, a = t.get(e), a || (a = {
          type: "script",
          instance: null,
          count: 0,
          state: null
        }, t.set(e, a)), a) : { type: "void", instance: null, count: 0, state: null };
      default:
        throw Error(d(444, l));
    }
  }
  function on(l) {
    return 'href="' + Rt(l) + '"';
  }
  function cu(l) {
    return 'link[rel="stylesheet"][' + l + "]";
  }
  function Zm(l) {
    return I({}, l, {
      "data-precedence": l.precedence,
      precedence: null
    });
  }
  function fy(l, t, e, a) {
    if (t = l.querySelector(
      'link[rel="preload"][as="style"][' + t + "]"
    )) {
      if (t[_u] !== !0) {
        a.loading = 1;
        return;
      }
    } else
      t = l.createElement("link"), t[_u] = !0, t.onload = t.onerror = lo.bind(null, t), ut(t, "link", e), $l(t), l.head.appendChild(t);
    a.preload = t, t.addEventListener("load", function() {
      return a.loading |= 1;
    }), t.addEventListener("error", function() {
      return a.loading |= 2;
    });
  }
  function rn(l) {
    return '[src="' + Rt(l) + '"]';
  }
  function fu(l) {
    return "script[async]" + l;
  }
  function Lm(l, t, e) {
    if (t.count++, t.instance === null)
      switch (t.type) {
        case "style":
          var a = l.querySelector(
            'style[data-href~="' + Rt(e.href) + '"]'
          );
          if (a)
            return t.instance = a, $l(a), a;
          var n = I({}, e, {
            "data-href": e.href,
            "data-precedence": e.precedence,
            href: null,
            precedence: null
          });
          return a = (l.ownerDocument || l).createElement(
            "style"
          ), $l(a), ut(a, "style", n), Hi(a, e.precedence, l), t.instance = a;
        case "stylesheet":
          n = on(e.href);
          var u = l.querySelector(
            cu(n)
          );
          if (u)
            return t.state.loading |= 4, t.instance = u, $l(u), u;
          a = Zm(e), (n = wt.get(n)) && ps(a, n), u = (l.ownerDocument || l).createElement("link"), $l(u);
          var i = u;
          return i._p = new Promise(function(c, s) {
            i.onload = c, i.onerror = s;
          }), ut(u, "link", a), t.state.loading |= 4, Hi(u, e.precedence, l), t.instance = u;
        case "script":
          return u = rn(e.src), (n = l.querySelector(
            fu(u)
          )) ? (t.instance = n, $l(n), n) : (a = e, (n = wt.get(u)) && (a = I({}, e), Ts(a, n)), l = l.ownerDocument || l, n = l.createElement("script"), $l(n), ut(n, "link", a), l.head.appendChild(n), t.instance = n);
        case "void":
          return null;
        default:
          throw Error(d(443, t.type));
      }
    else
      t.type === "stylesheet" && (t.state.loading & 4) === 0 && (a = t.instance, t.state.loading |= 4, Hi(a, e.precedence, l));
    return t.instance;
  }
  function Hi(l, t, e) {
    for (var a = e.querySelectorAll(
      'link[rel="stylesheet"][data-precedence],style[data-precedence]'
    ), n = a.length ? a[a.length - 1] : null, u = n, i = 0; i < a.length; i++) {
      var c = a[i];
      if (c.dataset.precedence === t) u = c;
      else if (u !== n) break;
    }
    u ? u.parentNode.insertBefore(l, u.nextSibling) : (t = e.nodeType === 9 ? e.head : e, t.insertBefore(l, t.firstChild));
  }
  function ps(l, t) {
    l.crossOrigin == null && (l.crossOrigin = t.crossOrigin), l.referrerPolicy == null && (l.referrerPolicy = t.referrerPolicy), l.title == null && (l.title = t.title);
  }
  function Ts(l, t) {
    l.crossOrigin == null && (l.crossOrigin = t.crossOrigin), l.referrerPolicy == null && (l.referrerPolicy = t.referrerPolicy), l.integrity == null && (l.integrity = t.integrity);
  }
  var qi = null;
  function Km(l, t, e) {
    if (qi === null) {
      var a = /* @__PURE__ */ new Map(), n = qi = /* @__PURE__ */ new Map();
      n.set(e, a);
    } else
      n = qi, a = n.get(e), a || (a = /* @__PURE__ */ new Map(), n.set(e, a));
    if (a.has(l)) return a;
    for (a.set(l, null), e = e.getElementsByTagName(l), n = 0; n < e.length; n++) {
      var u = e[n];
      if (!(u[Nn] || u[lt] || l === "link" && u.getAttribute("rel") === "stylesheet") && u.namespaceURI !== "http://www.w3.org/2000/svg") {
        var i = u.getAttribute(t) || "";
        i = l + i;
        var c = a.get(i);
        c ? c.push(u) : a.set(i, [u]);
      }
    }
    return a;
  }
  function Es(l, t, e) {
    l = l.ownerDocument || l, l.head.insertBefore(
      e,
      t === "title" ? l.querySelector("head > title") : null
    );
  }
  function sy(l, t, e) {
    if (e === 1 || t.itemProp != null) return !1;
    switch (l) {
      case "meta":
      case "title":
        return !0;
      case "style":
        if (typeof t.precedence != "string" || typeof t.href != "string" || t.href === "")
          break;
        return !0;
      case "link":
        if (typeof t.rel != "string" || typeof t.href != "string" || t.href === "" || t.onLoad || t.onError)
          break;
        return t.rel === "stylesheet" ? (l = t.disabled, typeof t.precedence == "string" && l == null) : !0;
      case "script":
        if (t.async && typeof t.async != "function" && typeof t.async != "symbol" && !t.onLoad && !t.onError && t.src && typeof t.src == "string")
          return !0;
    }
    return !1;
  }
  function Jm(l, t) {
    return l === "img" && t.src != null && t.src !== "" && t.onLoad == null && t.loading !== "lazy";
  }
  function $m(l) {
    return !(l.type === "stylesheet" && (l.state.loading & 3) === 0);
  }
  function km(l) {
    return (l.width || 100) * (l.height || 100) * (typeof devicePixelRatio == "number" ? devicePixelRatio : 1) * 0.25;
  }
  function Fm(l, t) {
    typeof t.decode == "function" && (l.imgCount++, t.complete || (l.imgBytes += km(t), l.suspenseyImages.push(t)), l = dy.bind(l), t.decode().then(l, l));
  }
  function oy(l, t, e, a) {
    if (e.type === "stylesheet" && (typeof a.media != "string" || matchMedia(a.media).matches !== !1) && (e.state.loading & 4) === 0) {
      if (e.instance === null) {
        var n = on(a.href), u = t.querySelector(
          cu(n)
        );
        if (u) {
          t = u._p, t !== null && typeof t == "object" && typeof t.then == "function" && (l.count++, l = su.bind(l), t.then(l, l)), e.state.loading |= 4, e.instance = u, $l(u);
          return;
        }
        u = t.ownerDocument || t, a = Zm(a), (n = wt.get(n)) && ps(a, n), u = u.createElement("link"), $l(u);
        var i = u;
        i._p = new Promise(function(c, s) {
          i.onload = c, i.onerror = s;
        }), ut(u, "link", a), e.instance = u;
      }
      l.stylesheets === null && (l.stylesheets = /* @__PURE__ */ new Map()), l.stylesheets.set(e, t), (t = e.state.preload) && (e.state.loading & 3) === 0 && (l.count++, e = su.bind(l), t.addEventListener("load", e), t.addEventListener("error", e));
    }
  }
  var Bi = 0;
  function ry(l, t) {
    return l.stylesheets && l.count === 0 && Gi(l, l.stylesheets), 0 < l.count || 0 < l.imgCount ? function(e) {
      var a = setTimeout(function() {
        if (l.stylesheets && Gi(l, l.stylesheets), l.unsuspend) {
          var u = l.unsuspend;
          l.unsuspend = null, u();
        }
      }, 6e4 + t);
      0 < l.imgBytes && Bi === 0 && (Bi = 62500 * j0());
      var n = setTimeout(
        function() {
          if (l.waitingForImages = !1, l.count === 0 && (l.stylesheets && Gi(l, l.stylesheets), l.unsuspend)) {
            var u = l.unsuspend;
            l.unsuspend = null, u();
          }
        },
        (l.imgBytes > Bi ? 50 : 800) + t
      );
      return l.unsuspend = e, function() {
        l.unsuspend = null, clearTimeout(a), clearTimeout(n);
      };
    } : null;
  }
  function Wm(l) {
    if (l.count === 0 && (l.imgCount === 0 || !l.waitingForImages)) {
      if (l.stylesheets) Gi(l, l.stylesheets);
      else if (l.unsuspend) {
        var t = l.unsuspend;
        l.unsuspend = null, t();
      }
    }
  }
  function su() {
    this.count--, Wm(this);
  }
  function dy() {
    this.imgCount--, Wm(this);
  }
  var Yi = null;
  function Gi(l, t) {
    l.stylesheets = null, l.unsuspend !== null && (l.count++, Yi = /* @__PURE__ */ new Map(), t.forEach(my, l), Yi = null, su.call(l));
  }
  function my(l, t) {
    if (!(t.state.loading & 4)) {
      var e = Yi.get(l);
      if (e) var a = e.get(null);
      else {
        e = /* @__PURE__ */ new Map(), Yi.set(l, e);
        for (var n = l.querySelectorAll(
          "link[data-precedence],style[data-precedence]"
        ), u = 0; u < n.length; u++) {
          var i = n[u];
          (i.nodeName === "LINK" || i.getAttribute("media") !== "not all") && (e.set(i.dataset.precedence, i), a = i);
        }
        a && e.set(null, a);
      }
      n = t.instance, i = n.getAttribute("data-precedence"), u = e.get(i) || a, u === a && e.set(null, n), e.set(i, n), this.count++, a = su.bind(this), n.addEventListener("load", a), n.addEventListener("error", a), u ? u.parentNode.insertBefore(n, u.nextSibling) : (l = l.nodeType === 9 ? l.head : l, l.insertBefore(n, l.firstChild)), t.state.loading |= 4;
    }
  }
  var dn = {
    $$typeof: al,
    Provider: null,
    Consumer: null,
    _currentValue: ce,
    _currentValue2: ce,
    _threadCount: 0
  };
  function vy(l, t, e, a, n, u, i, c, s) {
    this.tag = 1, this.containerInfo = l, this.pingCache = this.current = this.pendingChildren = null, this.timeoutHandle = -1, this.callbackNode = this.next = this.pendingContext = this.context = this.cancelPendingCommit = null, this.callbackPriority = 0, this.expirationTimes = tc(-1), this.entangledLanes = this.shellSuspendCounter = this.errorRecoveryDisabledLanes = this.expiredLanes = this.warmLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0, this.entanglements = tc(0), this.hiddenUpdates = tc(null), this.identifierPrefix = a, this.onUncaughtError = n, this.onCaughtError = u, this.onRecoverableError = i, this.pooledCache = null, this.pooledCacheLanes = 0, this.formState = s, this.transitionTypes = null, this.incompleteTransitions = /* @__PURE__ */ new Map();
  }
  function Im(l, t, e, a, n, u, i, c, s, y, p, E) {
    return l = new vy(
      l,
      t,
      e,
      i,
      s,
      y,
      p,
      E,
      c
    ), t = 1, u === !0 && (t |= 24), u = vt(3, null, null, t), l.current = u, u.stateNode = l, t = qc(), t.refCount++, l.pooledCache = t, t.refCount++, u.memoizedState = {
      element: a,
      isDehydrated: e,
      cache: t
    }, wc(u), l;
  }
  function Pm(l) {
    return l ? (l = Ba, l) : Ba;
  }
  function lv(l, t, e, a, n, u) {
    n = Pm(n), a.context === null ? a.context = n : a.pendingContext = n, a = He(t), a.payload = { element: e }, u = u === void 0 ? null : u, u !== null && (a.callback = u), e = qe(l, a, t), e !== null && (St(e, l, t), wn(e, l, t));
  }
  function tv(l, t) {
    if (l = l.memoizedState, l !== null && l.dehydrated !== null) {
      var e = l.retryLane;
      l.retryLane = e !== 0 && e < t ? e : t;
    }
  }
  function Ns(l, t) {
    tv(l, t), (l = l.alternate) && tv(l, t);
  }
  function ev(l) {
    if (l.tag === 13 || l.tag === 31) {
      var t = ua(l, 67108864);
      t !== null && St(t, l, 67108864), Ns(l, 67108864);
    }
  }
  function av(l) {
    if (l.tag === 13 || l.tag === 31) {
      var t = Ct();
      t = ec(t);
      var e = ua(l, t);
      e !== null && St(e, l, t), Ns(l, t);
    }
  }
  var mn = !0;
  function hy(l, t, e, a) {
    var n = G.T;
    G.T = null;
    var u = F.p;
    try {
      F.p = 2, _s(l, t, e, a);
    } finally {
      F.p = u, G.T = n;
    }
  }
  function yy(l, t, e, a) {
    var n = G.T;
    G.T = null;
    var u = F.p;
    try {
      F.p = 8, _s(l, t, e, a);
    } finally {
      F.p = u, G.T = n;
    }
  }
  function _s(l, t, e, a) {
    if (mn) {
      var n = zs(a);
      if (n === null)
        us(
          l,
          t,
          a,
          wi,
          e
        ), uv(l, a);
      else if (Sy(
        n,
        l,
        t,
        e,
        a
      ))
        a.stopPropagation();
      else if (uv(l, a), t & 4 && -1 < gy.indexOf(l)) {
        for (; n !== null; ) {
          var u = Oa(n);
          if (u !== null)
            switch (u.tag) {
              case 3:
                if (u = u.stateNode, u.current.memoizedState.isDehydrated) {
                  var i = la(u.pendingLanes);
                  if (i !== 0) {
                    var c = u;
                    for (c.pendingLanes |= 2, c.entangledLanes |= 2; i; ) {
                      var s = 1 << 31 - Nt(i);
                      c.entanglements[1] |= s, i &= ~s;
                    }
                    ie(u), (yl & 6) === 0 && (zi = Tt() + 500, eu(0));
                  }
                }
                break;
              case 31:
              case 13:
                c = ua(u, 2), c !== null && St(c, u, 2), Ai(), Ns(u, 2);
            }
          if (u = zs(a), u === null && us(
            l,
            t,
            a,
            wi,
            e
          ), u === n) break;
          n = u;
        }
        n !== null && a.stopPropagation();
      } else
        us(
          l,
          t,
          a,
          null,
          e
        );
    }
  }
  function zs(l) {
    return l = sc(l), Os(l);
  }
  var wi = null;
  function Os(l) {
    if (wi = null, l = ta(l), l !== null) {
      var t = q(l);
      if (t === null) l = null;
      else {
        var e = t.tag;
        if (e === 13) {
          if (l = Q(t), l !== null) return l;
          l = null;
        } else if (e === 31) {
          if (l = C(t), l !== null) return l;
          l = null;
        } else if (e === 3) {
          if (t.stateNode.current.memoizedState.isDehydrated)
            return t.tag === 3 ? t.stateNode.containerInfo : null;
          l = null;
        } else t !== l && (l = null);
      }
    }
    return wi = l, null;
  }
  function nv(l) {
    switch (l) {
      case "beforetoggle":
      case "cancel":
      case "click":
      case "close":
      case "contextmenu":
      case "copy":
      case "cut":
      case "auxclick":
      case "dblclick":
      case "dragend":
      case "dragstart":
      case "drop":
      case "focusin":
      case "focusout":
      case "input":
      case "invalid":
      case "keydown":
      case "keypress":
      case "keyup":
      case "mousedown":
      case "mouseup":
      case "paste":
      case "pause":
      case "play":
      case "pointercancel":
      case "pointerdown":
      case "pointerup":
      case "ratechange":
      case "reset":
      case "seeked":
      case "submit":
      case "toggle":
      case "touchcancel":
      case "touchend":
      case "touchstart":
      case "volumechange":
      case "change":
      case "selectionchange":
      case "textInput":
      case "compositionstart":
      case "compositionend":
      case "compositionupdate":
      case "beforeblur":
      case "afterblur":
      case "beforeinput":
      case "blur":
      case "fullscreenchange":
      case "fullscreenerror":
      case "focus":
      case "hashchange":
      case "popstate":
      case "select":
      case "selectstart":
        return 2;
      case "drag":
      case "dragenter":
      case "dragexit":
      case "dragleave":
      case "dragover":
      case "mousemove":
      case "mouseout":
      case "mouseover":
      case "pointermove":
      case "pointerout":
      case "pointerover":
      case "resize":
      case "scroll":
      case "touchmove":
      case "wheel":
      case "mouseenter":
      case "mouseleave":
      case "pointerenter":
      case "pointerleave":
        return 8;
      case "message":
        switch (jv()) {
          case Qs:
            return 2;
          case Vs:
            return 8;
          case bu:
          case Cv:
            return 32;
          case Zs:
            return 268435456;
          default:
            return 32;
        }
      default:
        return 32;
    }
  }
  var xs = !1, $e = null, ke = null, Fe = null, ou = /* @__PURE__ */ new Map(), ru = /* @__PURE__ */ new Map(), We = [], gy = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset".split(
    " "
  );
  function uv(l, t) {
    switch (l) {
      case "focusin":
      case "focusout":
        $e = null;
        break;
      case "dragenter":
      case "dragleave":
        ke = null;
        break;
      case "mouseover":
      case "mouseout":
        Fe = null;
        break;
      case "pointerover":
      case "pointerout":
        ou.delete(t.pointerId);
        break;
      case "gotpointercapture":
      case "lostpointercapture":
        ru.delete(t.pointerId);
    }
  }
  function du(l, t, e, a, n, u) {
    return l === null || l.nativeEvent !== u ? (l = {
      blockedOn: t,
      domEventName: e,
      eventSystemFlags: a,
      nativeEvent: u,
      targetContainers: [n]
    }, t !== null && (t = Oa(t), t !== null && ev(t)), l) : (l.eventSystemFlags |= a, t = l.targetContainers, n !== null && t.indexOf(n) === -1 && t.push(n), l);
  }
  function Sy(l, t, e, a, n) {
    switch (t) {
      case "focusin":
        return $e = du(
          $e,
          l,
          t,
          e,
          a,
          n
        ), !0;
      case "dragenter":
        return ke = du(
          ke,
          l,
          t,
          e,
          a,
          n
        ), !0;
      case "mouseover":
        return Fe = du(
          Fe,
          l,
          t,
          e,
          a,
          n
        ), !0;
      case "pointerover":
        var u = n.pointerId;
        return ou.set(
          u,
          du(
            ou.get(u) || null,
            l,
            t,
            e,
            a,
            n
          )
        ), !0;
      case "gotpointercapture":
        return u = n.pointerId, ru.set(
          u,
          du(
            ru.get(u) || null,
            l,
            t,
            e,
            a,
            n
          )
        ), !0;
    }
    return !1;
  }
  function iv(l) {
    var t = ta(l.target);
    if (t !== null) {
      var e = q(t);
      if (e !== null) {
        if (t = e.tag, t === 13) {
          if (t = Q(e), t !== null) {
            l.blockedOn = t, Ws(l.priority, function() {
              av(e);
            });
            return;
          }
        } else if (t === 31) {
          if (t = C(e), t !== null) {
            l.blockedOn = t, Ws(l.priority, function() {
              av(e);
            });
            return;
          }
        } else if (t === 3 && e.stateNode.current.memoizedState.isDehydrated) {
          l.blockedOn = e.tag === 3 ? e.stateNode.containerInfo : null;
          return;
        }
      }
    }
    l.blockedOn = null;
  }
  function Xi(l) {
    if (l.blockedOn !== null) return !1;
    for (var t = l.targetContainers; 0 < t.length; ) {
      var e = zs(l.nativeEvent);
      if (e === null) {
        e = l.nativeEvent;
        var a = new e.constructor(
          e.type,
          e
        );
        fc = a, e.target.dispatchEvent(a), fc = null;
      } else
        return t = Oa(e), t !== null && ev(t), l.blockedOn = e, !1;
      t.shift();
    }
    return !0;
  }
  function cv(l, t, e) {
    Xi(l) && e.delete(t);
  }
  function by() {
    xs = !1, $e !== null && Xi($e) && ($e = null), ke !== null && Xi(ke) && (ke = null), Fe !== null && Xi(Fe) && (Fe = null), ou.forEach(cv), ru.forEach(cv);
  }
  function Qi(l, t) {
    l.blockedOn === t && (l.blockedOn = null, xs || (xs = !0, o.unstable_scheduleCallback(
      o.unstable_NormalPriority,
      by
    )));
  }
  var Vi = null;
  function fv(l) {
    Vi !== l && (Vi = l, o.unstable_scheduleCallback(
      o.unstable_NormalPriority,
      function() {
        Vi === l && (Vi = null);
        for (var t = 0; t < l.length; t += 3) {
          var e = l[t], a = l[t + 1], n = l[t + 2];
          if (typeof a != "function") {
            if (Os(a || e) === null)
              continue;
            break;
          }
          var u = Oa(e);
          u !== null && (l.splice(t, 3), t -= 3, ff(
            u,
            {
              pending: !0,
              data: n,
              method: e.method,
              action: a
            },
            a,
            n
          ));
        }
      }
    ));
  }
  function vn(l) {
    function t(s) {
      return Qi(s, l);
    }
    $e !== null && Qi($e, l), ke !== null && Qi(ke, l), Fe !== null && Qi(Fe, l), ou.forEach(t), ru.forEach(t);
    for (var e = 0; e < We.length; e++) {
      var a = We[e];
      a.blockedOn === l && (a.blockedOn = null);
    }
    for (; 0 < We.length && (e = We[0], e.blockedOn === null); )
      iv(e), e.blockedOn === null && We.shift();
    if (e = (l.ownerDocument || l).$$reactFormReplay, e != null)
      for (a = 0; a < e.length; a += 3) {
        var n = e[a], u = e[a + 1], i = n[mt] || null;
        if (typeof u == "function")
          i || fv(e);
        else if (i) {
          var c = null;
          if (u && u.hasAttribute("formAction")) {
            if (n = u, i = u[mt] || null)
              c = i.formAction;
            else if (Os(n) !== null) continue;
          } else c = i.action;
          typeof c == "function" ? e[a + 1] = c : (e.splice(a, 3), a -= 3), fv(e);
        }
      }
  }
  function sv() {
    function l(u) {
      u.canIntercept && u.info === "react-transition" && u.intercept({
        handler: function() {
          return new Promise(function(i) {
            return n = i;
          });
        },
        focusReset: "manual",
        scroll: "manual"
      });
    }
    function t() {
      n !== null && (n(), n = null), a || setTimeout(e, 20);
    }
    function e() {
      if (!a && !navigation.transition) {
        var u = navigation.currentEntry;
        u && u.url != null && navigation.navigate(u.url, {
          state: u.getState(),
          info: "react-transition",
          history: "replace"
        });
      }
    }
    if (typeof navigation == "object") {
      var a = !1, n = null;
      return navigation.addEventListener("navigate", l), navigation.addEventListener("navigatesuccess", t), navigation.addEventListener("navigateerror", t), setTimeout(e, 100), function() {
        a = !0, navigation.removeEventListener("navigate", l), navigation.removeEventListener("navigatesuccess", t), navigation.removeEventListener("navigateerror", t), n !== null && (n(), n = null);
      };
    }
  }
  function As(l) {
    this._internalRoot = l;
  }
  Zi.prototype.render = As.prototype.render = function(l) {
    var t = this._internalRoot;
    if (t === null) throw Error(d(409));
    var e = t.current, a = Ct();
    lv(e, a, l, t, null, null);
  }, Zi.prototype.unmount = As.prototype.unmount = function() {
    var l = this._internalRoot;
    if (l !== null) {
      this._internalRoot = null;
      var t = l.containerInfo;
      lv(l.current, 2, null, l, null, null), Ai(), t[za] = null;
    }
  };
  function Zi(l) {
    this._internalRoot = l;
  }
  Zi.prototype.unstable_scheduleHydration = function(l) {
    if (l) {
      var t = Fs();
      l = { blockedOn: null, target: l, priority: t };
      for (var e = 0; e < We.length && t !== 0 && t < We[e].priority; e++) ;
      We.splice(e, 0, l), e === 0 && iv(l);
    }
  };
  var ov = U.version;
  if (ov !== "19.3.1")
    throw Error(
      d(
        527,
        ov,
        "19.3.1"
      )
    );
  F.findDOMNode = function(l) {
    var t = l._reactInternals;
    if (t === void 0)
      throw typeof l.render == "function" ? Error(d(188)) : (l = Object.keys(l).join(","), Error(d(268, l)));
    return l = O(t), l = l !== null ? x(l) : null, l = l === null ? null : l.stateNode, l;
  };
  var py = {
    bundleType: 0,
    version: "19.3.1",
    rendererPackageName: "react-dom",
    currentDispatcherRef: G,
    reconcilerVersion: "19.3.1"
  };
  if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u") {
    var Li = __REACT_DEVTOOLS_GLOBAL_HOOK__;
    if (!Li.isDisabled && Li.supportsFiber)
      try {
        pn = Li.inject(
          py
        ), Et = Li;
      } catch {
      }
  }
  return vu.createRoot = function(l, t) {
    if (!X(l)) throw Error(d(299));
    var e = !1, a = "", n = Pr, u = ld, i = td;
    return t != null && (t.unstable_strictMode === !0 && (e = !0), t.identifierPrefix !== void 0 && (a = t.identifierPrefix), t.onUncaughtError !== void 0 && (n = t.onUncaughtError), t.onCaughtError !== void 0 && (u = t.onCaughtError), t.onRecoverableError !== void 0 && (i = t.onRecoverableError)), t = Im(
      l,
      1,
      !1,
      null,
      null,
      e,
      a,
      null,
      n,
      u,
      i,
      sv
    ), l[za] = t.current, ns(l), new As(t);
  }, vu.hydrateRoot = function(l, t, e) {
    if (!X(l)) throw Error(d(299));
    var a = !1, n = "", u = Pr, i = ld, c = td, s = null;
    return e != null && (e.unstable_strictMode === !0 && (a = !0), e.identifierPrefix !== void 0 && (n = e.identifierPrefix), e.onUncaughtError !== void 0 && (u = e.onUncaughtError), e.onCaughtError !== void 0 && (i = e.onCaughtError), e.onRecoverableError !== void 0 && (c = e.onRecoverableError), e.formState !== void 0 && (s = e.formState)), t = Im(
      l,
      1,
      !0,
      t,
      e ?? null,
      a,
      n,
      s,
      u,
      i,
      c,
      sv
    ), t.context = Pm(null), e = t.current, a = Ct(), a = ec(a), n = He(a), n.callback = null, qe(e, n, a), e = a, t.current.lanes = e, En(t, e), ie(t), l[za] = t.current, ns(l), new Zi(t);
  }, vu.version = "19.3.1", vu;
}
var pv;
function Cy() {
  if (pv) return Cs.exports;
  pv = 1;
  function o() {
    if (!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ > "u" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE != "function"))
      try {
        __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(o);
      } catch (U) {
        console.error(U);
      }
  }
  return o(), Cs.exports = jy(), Cs.exports;
}
var Dy = Cy(), k = Gs();
const bt = ["one_shot", "tool_feedback"], Ne = {
  one_shot: "One-shot",
  tool_feedback: "Diagnostic-guided refinement"
}, Ki = {
  compilationPassed: { label: "Compilation / validation passed", description: "Final Bicep compiled to ARM or Terraform passed schema validation for the selected target.", unknown: "compilationUnknown" },
  generationFailures: { label: "Generation failures", description: "Workflows whose final generation failed. A lower percentage is better.", lowerIsBetter: !0 },
  operationalErrors: { label: "Operational errors", description: "Workflows with an execution or validator operational error. A lower percentage is better.", lowerIsBetter: !0 }
}, Tv = ["compilationPassed", "generationFailures", "operationalErrors"], Ry = [
  "evaluated",
  "accepted",
  "acceptanceUnknown",
  "compilationPassed",
  "compilationUnknown",
  "visiblePassed",
  "generationFailures",
  "operationalErrors"
];
function Bs(o) {
  return { one_shot: o("one_shot"), tool_feedback: o("tool_feedback") };
}
function Hs(o, U) {
  if (!Number.isSafeInteger(U) || U < 0 || !Number.isSafeInteger(o + U)) throw new RangeError("Invalid or overflowing comparison count.");
  return o + U;
}
function Ev(o) {
  const U = o.reduce((X, q) => Hs(X, q.completed), 0), z = o.reduce((X, q) => Hs(X, q.total), 0), d = Bs((X) => {
    const q = o.map((C) => C.conditions[X]), Q = {
      evaluated: 0,
      accepted: 0,
      acceptanceUnknown: 0,
      compilationPassed: 0,
      compilationUnknown: 0,
      visiblePassed: 0,
      generationFailures: 0,
      operationalErrors: 0,
      meanAttempts: null,
      meanElapsedSeconds: null
    };
    for (const C of Ry) Q[C] = q.reduce((A, O) => Hs(A, C === "acceptanceUnknown" ? O[C] ?? 0 : O[C]), 0);
    for (const C of ["meanAttempts", "meanElapsedSeconds"]) {
      const A = q.filter((O) => O.evaluated > 0);
      Q[C] = Q.evaluated && A.every((O) => O[C] !== null && Number.isFinite(O[C]) && O[C] >= 0) ? A.reduce((O, x) => O + Number(x[C]) * x.evaluated, 0) / Q.evaluated : null;
    }
    return Q;
  });
  return { completed: U, total: z, conditions: d };
}
function qs(o, U, z) {
  const d = BigInt(o[z]) * BigInt(U.evaluated) - BigInt(U[z]) * BigInt(o.evaluated);
  return d > 0n ? 1 : d < 0n ? -1 : 0;
}
function Nv(o, U) {
  const z = Ki[U];
  if (!z) throw new RangeError("Unknown comparison metric.");
  const d = z.unknown, X = bt.some((O) => !o[O].evaluated) ? "All conditions need completed observations before ranking." : d && bt.some((O) => o[O][d] > 0) ? "Unknown or blocked evidence could change this ranking." : null;
  if (X) return { best: [], worst: [], reason: X, entries: Bs(() => ({ kind: "unavailable", label: "Not ranked", arrow: "", reason: X })) };
  const q = [...bt].sort((O, x) => qs(o[O], o[x], U) * (z.lowerIsBetter ? 1 : -1)), Q = bt.filter((O) => qs(o[O], o[q[0]], U) === 0), C = bt.filter((O) => qs(o[O], o[q[q.length - 1]], U) === 0), A = Bs((O) => Q.length === bt.length ? { kind: "tie", label: "All tied", arrow: "=" } : Q.includes(O) ? { kind: "best", label: Q.length > 1 ? "Best (tie)" : "Best", arrow: z.lowerIsBetter ? "↓" : "↑" } : C.includes(O) ? { kind: "worst", label: C.length > 1 ? "Worst (tie)" : "Worst", arrow: z.lowerIsBetter ? "↑" : "↓" } : { kind: "middle", label: "Middle", arrow: "↔" });
  return { best: Q, worst: C, entries: A, reason: null };
}
const Vl = (o) => o == null ? "Unknown" : new Intl.NumberFormat().format(o), hu = (o, U) => U ? `${(100 * o / U).toFixed(1)}%` : "Not evaluated";
function hn(o) {
  return o === null || !Number.isFinite(o) ? "Unknown" : o < 0 ? "Clock mismatch" : o < 60 ? `${o.toFixed(1)}s` : o < 3600 ? `${Math.floor(o / 60)}m ${Math.floor(o % 60)}s` : `${Math.floor(o / 3600)}h ${Math.floor(o % 3600 / 60)}m`;
}
function Ys({ status: o }) {
  return /* @__PURE__ */ f.jsx("span", { className: `badge ${["passed", "Accepted"].includes(o) ? "good" : ["failed", "Not accepted"].includes(o) ? "bad" : "neutral"}`, children: o });
}
function Xt({ id: o, title: U, children: z, folds: d, className: X = "panel" }) {
  const q = d.states[o] ?? !0;
  return /* @__PURE__ */ f.jsxs("details", { className: "monitor-collapse", open: q, onToggle: (Q) => {
    Q.currentTarget.open !== q && d.setOpen(o, Q.currentTarget.open);
  }, children: [
    /* @__PURE__ */ f.jsx("summary", { children: /* @__PURE__ */ f.jsx("h2", { children: U }) }),
    /* @__PURE__ */ f.jsx("section", { id: o, className: X, children: z })
  ] });
}
function yn({ caption: o, headings: U, children: z, className: d = "", bodyId: X }) {
  return /* @__PURE__ */ f.jsx("div", { className: `table-scroll ${d}`, children: /* @__PURE__ */ f.jsxs("table", { children: [
    /* @__PURE__ */ f.jsx("caption", { className: "sr-only", children: o }),
    /* @__PURE__ */ f.jsx("thead", { children: /* @__PURE__ */ f.jsx("tr", { children: U.map((q) => /* @__PURE__ */ f.jsx("th", { scope: "col", children: q }, q)) }) }),
    /* @__PURE__ */ f.jsx("tbody", { id: X, children: z })
  ] }) });
}
function _v({ rank: o }) {
  return /* @__PURE__ */ f.jsxs("span", { className: `rank-badge rank-${o.kind}`, title: o.reason, children: [
    /* @__PURE__ */ f.jsx("span", { "aria-hidden": "true", children: o.arrow }),
    /* @__PURE__ */ f.jsx("span", { children: o.label })
  ] });
}
function My(o) {
  const [U, z] = k.useState("compilationPassed"), [d, X] = k.useState(null), q = o.models.filter((Q) => d === null || d.includes(Q.model));
  return { metric: U, setMetric: z, models: q, setSelection: X };
}
function Uy({ snapshot: o, state: U }) {
  const { metric: z, setMetric: d, models: X, setSelection: q } = U, Q = Ki[z], C = X.map((A) => A.model);
  return /* @__PURE__ */ f.jsxs(f.Fragment, { children: [
    /* @__PURE__ */ f.jsxs("div", { className: "section-heading", children: [
      /* @__PURE__ */ f.jsx("p", { className: "eyebrow", children: "SCENARIO COMPARISON" }),
      /* @__PURE__ */ f.jsxs("label", { htmlFor: "comparison-metric", children: [
        "Metric",
        /* @__PURE__ */ f.jsx(
          "select",
          {
            id: "comparison-metric",
            value: z,
            onChange: (A) => {
              const O = Tv.find((x) => x === A.target.value);
              O && d(O);
            },
            children: Tv.map((A) => /* @__PURE__ */ f.jsx("option", { value: A, children: Ki[A].label }, A))
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ f.jsxs("fieldset", { className: "comparison-model-filter", children: [
      /* @__PURE__ */ f.jsx("legend", { children: "Models (multi-select)" }),
      /* @__PURE__ */ f.jsx("div", { id: "comparison-model-options", className: "comparison-model-options", children: o.models.map(({ model: A }) => /* @__PURE__ */ f.jsxs("label", { className: "toggle model-choice", children: [
        /* @__PURE__ */ f.jsx(
          "input",
          {
            type: "checkbox",
            value: A,
            checked: C.includes(A),
            onChange: (O) => q(O.target.checked ? [...C, A] : C.filter((x) => x !== A))
          }
        ),
        /* @__PURE__ */ f.jsx("span", { children: A })
      ] }, A)) }),
      /* @__PURE__ */ f.jsxs("div", { className: "comparison-selection-actions", children: [
        /* @__PURE__ */ f.jsx("button", { id: "comparison-all-models", onClick: () => q(null), children: "All models" }),
        /* @__PURE__ */ f.jsx("button", { id: "comparison-clear-models", onClick: () => q([]), children: "Clear selection" })
      ] })
    ] }),
    /* @__PURE__ */ f.jsx("p", { id: "comparison-selection", className: "micro", "aria-live": "polite", children: C.length ? `Pooling ${C.length} selected model(s) for ${o.target}: ${C.join(", ")}.` : "Select at least one model. No results are pooled or ranked for an empty selection." }),
    /* @__PURE__ */ f.jsxs("p", { id: "scenario-comparison-note", className: "micro", children: [
      Q.label,
      ": ",
      Q.description,
      " Each condition cell sums the selected models' completed repetitions for that scenario."
    ] }),
    !!C.length && /* @__PURE__ */ f.jsx("div", { className: "table-scroll", children: /* @__PURE__ */ f.jsxs("table", { id: "scenario-comparison", children: [
      /* @__PURE__ */ f.jsx("caption", { className: "sr-only", children: "Selected metric counts and percentages by scenario, model and condition" }),
      /* @__PURE__ */ f.jsxs("thead", { children: [
        /* @__PURE__ */ f.jsxs("tr", { children: [
          /* @__PURE__ */ f.jsx("th", { scope: "col", rowSpan: 2, children: "Scenario" }),
          /* @__PURE__ */ f.jsxs("th", { colSpan: bt.length, scope: "colgroup", children: [
            "Selected models pooled (",
            C.length,
            ")"
          ] })
        ] }),
        /* @__PURE__ */ f.jsx("tr", { children: bt.map((A) => /* @__PURE__ */ f.jsx("th", { scope: "col", children: Ne[A] }, A)) })
      ] }),
      /* @__PURE__ */ f.jsx("tbody", { children: o.scenarios.map((A) => {
        const O = Ev(A.models.filter((g) => C.includes(g.model))), x = Nv(O.conditions, z);
        return /* @__PURE__ */ f.jsxs("tr", { children: [
          /* @__PURE__ */ f.jsx("th", { scope: "row", children: A.scenario }),
          bt.map((g) => {
            const M = O.conditions[g], B = Q.unknown ? M[Q.unknown] : 0;
            return /* @__PURE__ */ f.jsxs(
              "td",
              {
                className: "scenario-metric-cell",
                "data-scenario": A.scenario,
                "data-models": JSON.stringify(C),
                "data-condition": g,
                title: `${A.scenario} / pooled ${C.join(", ")} / ${Ne[g]} / ${Q.label}`,
                children: [
                  /* @__PURE__ */ f.jsx("strong", { children: M.evaluated && B === M.evaluated ? "Unassessed / unknown" : M.evaluated ? `${M[z]} / ${M.evaluated} (${hu(M[z], M.evaluated)})` : O.total ? "Not evaluated" : "Not scheduled" }),
                  O.completed < O.total && /* @__PURE__ */ f.jsxs("p", { className: "micro", children: [
                    O.completed,
                    " / ",
                    O.total,
                    " planned trials completed"
                  ] }),
                  !!B && /* @__PURE__ */ f.jsxs("p", { className: "micro", children: [
                    B,
                    " unknown / blocked; not counted as passed"
                  ] }),
                  /* @__PURE__ */ f.jsx(_v, { rank: x.entries[g] })
                ]
              },
              g
            );
          })
        ] }, A.scenario);
      }) })
    ] }) }),
    /* @__PURE__ */ f.jsx("p", { className: "micro", children: "Selected models are pooled by summing counts and denominators, not averaging percentages. Green = best, red = worst within a scenario; failure metrics prefer lower rates. Ties are explicit and unknown evidence prevents ranking. Arrows use unrounded rates, not statistical significance. Other model/workflow filters do not change this comparison." })
  ] });
}
function Hy({ snapshot: o, state: U }) {
  const { metric: z, models: d } = U, X = Ev(d), q = Nv(X.conditions, z), Q = Ki[z], C = q.best[0] ? X.conditions[q.best[0]] : null, A = d.length ? q.reason ? `No recommendation yet: ${q.reason}` : C && z === "compilationPassed" && !C.compilationPassed ? "No condition produced a compiler/provider-valid outcome in the selected completed trials." : C && q.best.length > 1 ? `No unique best condition: ${q.best.map((O) => Ne[O]).join(", ")} are tied at ${C[z]} / ${C.evaluated} (${hu(C[z], C.evaluated)}) for ${Q.label}.` : C ? `${Ne[q.best[0]]} has the ${Q.lowerIsBetter ? "lowest" : "highest"} observed rate for ${Q.label}: ${C[z]} / ${C.evaluated} (${hu(C[z], C.evaluated)}). This ranks only the selected metric, not overall requirement satisfaction or performance on a new run.` : "" : "Select at least one comparison model to identify the best observed condition.";
  return /* @__PURE__ */ f.jsxs(f.Fragment, { children: [
    /* @__PURE__ */ f.jsx("p", { className: "eyebrow", children: "BEST OBSERVED CONDITION" }),
    /* @__PURE__ */ f.jsx("p", { id: "best-condition-summary", className: "notice", "aria-live": "polite", children: A }),
    /* @__PURE__ */ f.jsx("p", { id: "best-condition-scope", className: "micro", children: d.length ? `${o.target} / ${d.map((O) => O.model).join(", ")} / all ${o.scenarios.length} scenarios / ${X.completed} of ${X.total} planned paired trials completed.` : "No models selected." }),
    /* @__PURE__ */ f.jsx(
      yn,
      {
        caption: "Conditions ranked by the selected comparison metric, pooled across selected models and all scenarios",
        headings: ["Condition", Q.label, "Observed rank", "Mean attempts", "Mean elapsed", "Operational errors"],
        children: !!d.length && bt.map((O) => {
          const x = X.conditions[O];
          return /* @__PURE__ */ f.jsxs("tr", { "data-condition": O, children: [
            /* @__PURE__ */ f.jsx("td", { children: Ne[O] }),
            /* @__PURE__ */ f.jsx("td", { children: Q.unknown && x[Q.unknown] ? "Unassessed / unknown" : `${x[z]} / ${x.evaluated} (${hu(x[z], x.evaluated)})` }),
            /* @__PURE__ */ f.jsx("td", { children: /* @__PURE__ */ f.jsx(_v, { rank: q.entries[O] }) }),
            /* @__PURE__ */ f.jsx("td", { children: x.meanAttempts?.toFixed(2) ?? "Unknown" }),
            /* @__PURE__ */ f.jsx("td", { children: hn(x.meanElapsedSeconds) }),
            /* @__PURE__ */ f.jsxs("td", { children: [
              Vl(x.operationalErrors),
              " / ",
              x.evaluated
            ] })
          ] }, O);
        })
      }
    ),
    /* @__PURE__ */ f.jsx("p", { className: "micro", children: "Ranking follows the selected compiler/provider or failure metric. Requirement satisfaction remains unassessed. Ties are not broken using latency or attempts. Conditions share initial candidates. These descriptive results do not establish significance, runtime correctness or general model superiority." })
  ] });
}
function Pe(o) {
  return o instanceof Error ? o.message : String(o);
}
async function gn(o, U) {
  const z = await fetch(o, { cache: "no-store", ...U }), d = await z.json();
  if (!z.ok)
    throw new Error(typeof d == "object" && d !== null && "message" in d && typeof d.message == "string" ? d.message : `Request failed (${z.status}).`);
  return d;
}
function Sn(o, U, z) {
  return gn(o, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(U),
    signal: z
  });
}
function qy({ selection: o, onClose: U }) {
  const [z, d] = k.useState(null), [X, q] = k.useState(""), Q = k.useRef(null), { run: C, trial: A, arm: O } = o;
  return k.useEffect(() => {
    const x = new AbortController();
    return d(null), q(""), Q.current?.scrollIntoView?.({ block: "start" }), gn(`/api/detail?${new URLSearchParams({ run: C, trial: A, arm: O })}`, { signal: x.signal }).then(
      (g) => {
        x.signal.aborted || d(g);
      },
      (g) => {
        x.signal.aborted || q(Pe(g));
      }
    ), () => x.abort();
  }, [C, A, O]), /* @__PURE__ */ f.jsxs("div", { ref: Q, children: [
    /* @__PURE__ */ f.jsxs("div", { className: "section-heading", children: [
      /* @__PURE__ */ f.jsx("p", { className: "eyebrow", children: "RECORDED OUTCOME EXPLANATION" }),
      /* @__PURE__ */ f.jsx("button", { id: "close-detail", onClick: U, children: "Close details" })
    ] }),
    /* @__PURE__ */ f.jsx("h3", { id: "detail-title", children: z ? `${z.scenario} / ${z.model} / repetition ${z.repetition} / ${z.variant ?? "original"} / ${Ne[z.arm]}` : "Loading recorded workflow evidence" }),
    /* @__PURE__ */ f.jsx("p", { id: "detail-summary", className: "notice", role: "status", "aria-live": "polite", children: X ? `Outcome details could not be loaded: ${X}` : z ? `${z.accepted === null ? "Unassessed" : z.accepted ? "Accepted" : "Not accepted"}: ${z.summary}` : "Reading saved results. No model calls or evaluation changes." }),
    z && /* @__PURE__ */ f.jsxs(f.Fragment, { children: [
      /* @__PURE__ */ f.jsxs("p", { className: "micro", children: [
        z.attempts,
        " generation attempt(s); condition budget ",
        z.attemptLimit ?? "unknown",
        ". This explanation interprets saved evidence; it does not rescore the experiment."
      ] }),
      /* @__PURE__ */ f.jsx("h3", { children: "Separate acceptance gates" }),
      /* @__PURE__ */ f.jsx("div", { id: "detail-gates", children: z.gates.map((x) => /* @__PURE__ */ f.jsxs("div", { className: "gate-line", children: [
        /* @__PURE__ */ f.jsx("strong", { children: x.name }),
        /* @__PURE__ */ f.jsx(Ys, { status: x.status }),
        /* @__PURE__ */ f.jsx("p", { className: "micro", children: x.description })
      ] }, x.name)) }),
      /* @__PURE__ */ f.jsx("h3", { children: "Why generation or refinement stopped" }),
      /* @__PURE__ */ f.jsx("p", { children: z.stopping }),
      /* @__PURE__ */ f.jsx("p", { className: "micro", children: z.sharedInitial }),
      !!z.policyFailures.length && /* @__PURE__ */ f.jsxs("div", { id: "detail-policies", children: [
        /* @__PURE__ */ f.jsx("h3", { children: "Compiler/provider diagnostics" }),
        z.policyFailures.map((x, g) => /* @__PURE__ */ f.jsx("pre", { className: "validator-diagnostic", children: x }, g))
      ] }),
      !!z.warnings.length && /* @__PURE__ */ f.jsx("div", { id: "detail-warnings", className: "notice", children: z.warnings.map((x) => /* @__PURE__ */ f.jsx("p", { children: x }, x)) }),
      /* @__PURE__ */ f.jsx("nav", { id: "detail-artifacts", "aria-label": "Download workflow evidence", children: z.artifacts.map(([x, g]) => /* @__PURE__ */ f.jsx("a", { href: `/api/detail/artifact?${new URLSearchParams({ run: C, trial: A, arm: O, file: x })}`, download: !0, children: g }, x)) })
    ] })
  ] });
}
const By = [
  "execution-selection",
  "run-metrics",
  "outcomes",
  "scenario-comparison-panel",
  "scenarios",
  "usage",
  "token-breakdown",
  "workflows",
  "warnings",
  "workflow-detail",
  "saved-evidence",
  "best-condition"
];
function Yy({ snapshot: o, folds: U }) {
  const [z, d] = k.useState(""), [X, q] = k.useState(""), [Q, C] = k.useState(""), [A, O] = k.useState(null), x = My(o);
  k.useEffect(() => {
    O(null);
  }, [o.run, o.target, o.variant]);
  const g = o.models.find((N) => N.model === z), M = o.scenarios.some((N) => N.scenario === X) ? X : "", B = g?.conditions ?? o.conditions, sl = o.status === "started", vl = (Date.now() - Date.parse(o.updatedAt)) / 1e3, tl = [...o.warnings, ...sl && vl > 600 ? [`No completed-trial update in ${hn(vl)}. A long trial or an interrupted runner may cause this; process liveness is not inferred.`] : []], Rl = o.trials.filter((N) => (!g || N.model === g.model) && (!M || N.scenario === M) && (!Q || (Q === "passed" ? N.compilation === "passed" : Q === "unassessed" ? N.accepted === null : N.compilation !== "passed" || N.operationalError || N.generationFailed))), Ol = B.tool_feedback, ct = B.one_shot;
  return /* @__PURE__ */ f.jsxs("div", { id: "dashboard", children: [
    /* @__PURE__ */ f.jsxs("div", { className: "scope", children: [
      /* @__PURE__ */ f.jsxs("span", { id: "scope-label", children: [
        o.cloudEnabled ? "CLOUD-ENABLED STUDY" : "STATIC ONLY",
        " / ",
        o.target,
        " / ",
        o.variant ?? "original"
      ] }),
      /* @__PURE__ */ f.jsx("span", { children: "Static acceptance is not proof of deployment or network behavior." })
    ] }),
    /* @__PURE__ */ f.jsx("p", { id: "target-profile", className: "micro", children: "IaC Harness Orchestrator: native compiler/provider validation only. No custom scenario evaluator or automated quality verdict. Requirement satisfaction awaits human review. Usage breakdowns cover the whole execution." }),
    /* @__PURE__ */ f.jsxs(Xt, { id: "run-metrics", title: "Run progress", className: "metrics", folds: U, children: [
      /* @__PURE__ */ f.jsxs("article", { className: "metric", children: [
        /* @__PURE__ */ f.jsx("p", { className: "eyebrow", children: "PAIRED TRIALS" }),
        /* @__PURE__ */ f.jsxs("p", { id: "trial-count", className: "metric-value", children: [
          o.completed,
          " / ",
          o.total
        ] }),
        /* @__PURE__ */ f.jsx("progress", { id: "run-progress", max: o.total, value: o.completed, "aria-label": "Completed paired trials" }),
        /* @__PURE__ */ f.jsxs("p", { className: "micro", children: [
          hu(o.completed, o.total),
          " for selected target and prompt variant / ",
          o.completed * bt.length,
          " workflows. Whole execution: ",
          o.executionCompleted,
          "/",
          o.executionTotal,
          " paired trials."
        ] })
      ] }),
      /* @__PURE__ */ f.jsxs("article", { className: "metric", children: [
        /* @__PURE__ */ f.jsx("p", { className: "eyebrow", children: "GENERATION REQUESTS" }),
        /* @__PURE__ */ f.jsx("p", { id: "request-count", className: "metric-value", children: Vl(o.generationRequests) }),
        /* @__PURE__ */ f.jsxs("p", { className: "micro", children: [
          "Whole execution: maximum ",
          Vl(o.maximumGenerationRequests),
          " generation requests; backend calls may differ. Token accounting and wall time also cover all targets."
        ] }),
        /* @__PURE__ */ f.jsx("p", { className: "micro", children: "Saved ledger; shared initial counted once." })
      ] }),
      /* @__PURE__ */ f.jsxs("article", { className: "metric", children: [
        /* @__PURE__ */ f.jsx("p", { className: "eyebrow", children: "ELAPSED WALL TIME" }),
        /* @__PURE__ */ f.jsx("p", { id: "elapsed", className: "metric-value", children: hn(((o.completedAt ? Date.parse(o.completedAt) : Date.now()) - Date.parse(o.createdAt)) / 1e3) }),
        /* @__PURE__ */ f.jsx("p", { className: "micro", children: "Since run creation; includes idle time." }),
        /* @__PURE__ */ f.jsx("p", { className: "micro", children: o.activeJob ? `${o.activeJob.retryTrialIndex ? `Retrying operationally failed trial ${o.activeJob.retryTrialIndex}` : "Next unfinished"}: ${o.activeJob.scenario}, ${o.activeJob.model}, rep ${o.activeJob.repetition}.` : "No unfinished scheduled trial recorded." })
      ] }),
      /* @__PURE__ */ f.jsxs("article", { className: "metric", children: [
        /* @__PURE__ */ f.jsx("p", { className: "eyebrow", children: "OPERATIONAL ERRORS" }),
        /* @__PURE__ */ f.jsx("p", { id: "error-count", className: "metric-value", children: Vl(bt.reduce((N, Nl) => N + o.conditions[Nl].operationalErrors, 0)) }),
        /* @__PURE__ */ f.jsx("p", { className: "micro", children: "Completed condition workflows." }),
        /* @__PURE__ */ f.jsxs("p", { className: "micro", children: [
          bt.reduce((N, Nl) => N + o.conditions[Nl].generationFailures, 0),
          " workflows with generation failure"
        ] })
      ] })
    ] }),
    /* @__PURE__ */ f.jsxs(Xt, { id: "outcomes", title: "Static outcomes", folds: U, children: [
      /* @__PURE__ */ f.jsxs("div", { className: "section-heading", children: [
        /* @__PURE__ */ f.jsx("p", { className: "eyebrow", children: "CONTROLLED COMPARISON" }),
        /* @__PURE__ */ f.jsxs("label", { htmlFor: "model-filter", children: [
          "Model",
          /* @__PURE__ */ f.jsxs("select", { id: "model-filter", value: g?.model ?? "", onChange: (N) => d(N.target.value), children: [
            /* @__PURE__ */ f.jsx("option", { value: "", children: "All models" }),
            o.models.map((N) => /* @__PURE__ */ f.jsx("option", { children: N.model }, N.model))
          ] })
        ] })
      ] }),
      /* @__PURE__ */ f.jsx("p", { className: "micro", children: "Compiler/provider validation only. Requirement satisfaction remains unassessed; no scenario-specific evaluator is used." }),
      /* @__PURE__ */ f.jsx(yn, { caption: "Condition outcomes for the selected model", bodyId: "condition-rows", headings: ["Condition", "Compilable", "Mean attempts", "Mean elapsed"], children: bt.map((N) => {
        const Nl = B[N];
        return /* @__PURE__ */ f.jsxs("tr", { children: [
          /* @__PURE__ */ f.jsx("td", { className: "arm-name", children: Ne[N] }),
          /* @__PURE__ */ f.jsxs("td", { children: [
            Nl.compilationPassed,
            " / ",
            Nl.evaluated,
            Nl.compilationUnknown ? ` (${Nl.compilationUnknown} unknown)` : ""
          ] }),
          /* @__PURE__ */ f.jsx("td", { children: Nl.meanAttempts?.toFixed(2) ?? "Unknown" }),
          /* @__PURE__ */ f.jsx("td", { children: hn(Nl.meanElapsedSeconds) })
        ] }, N);
      }) }),
      /* @__PURE__ */ f.jsx("p", { className: "comparison", children: Ol.evaluated && !Ol.compilationUnknown && !ct.compilationUnknown ? `Diagnostic-guided refinement minus one-shot: ${((Ol.compilationPassed - ct.compilationPassed) / Ol.evaluated * 100).toFixed(1)} percentage points in completed paired trials. Descriptive, not a significance claim.` : "No complete compiler/provider evidence to compare yet. Requirement satisfaction remains unassessed." })
    ] }),
    /* @__PURE__ */ f.jsx(Xt, { id: "scenario-comparison-panel", title: "Selected models / scenario / condition", folds: U, children: /* @__PURE__ */ f.jsx(Uy, { snapshot: o, state: x }) }),
    /* @__PURE__ */ f.jsxs("div", { className: "two-column", children: [
      /* @__PURE__ */ f.jsxs(Xt, { id: "scenarios", title: "Scenarios", folds: U, children: [
        /* @__PURE__ */ f.jsx("p", { className: "eyebrow", children: "BENCHMARK COVERAGE" }),
        /* @__PURE__ */ f.jsx("span", { className: "micro", children: "Completed / planned paired trials" }),
        /* @__PURE__ */ f.jsx("div", { id: "scenario-grid", className: "scenario-grid", children: o.scenarios.map((N) => /* @__PURE__ */ f.jsxs("article", { className: "scenario", children: [
          /* @__PURE__ */ f.jsx("strong", { children: N.scenario }),
          /* @__PURE__ */ f.jsx("progress", { max: N.total, value: N.completed, "aria-label": `${N.scenario}: ${N.completed} of ${N.total} paired trials completed` }),
          /* @__PURE__ */ f.jsxs("p", { className: "micro", children: [
            N.completed,
            " / ",
            N.total
          ] }),
          /* @__PURE__ */ f.jsx("p", { className: "micro", children: N.feedback.acceptanceUnknown ? "Requirement review pending" : `Feedback accepted ${N.feedback.accepted}/${N.feedback.evaluated}` })
        ] }, N.scenario)) })
      ] }),
      /* @__PURE__ */ f.jsxs(Xt, { id: "usage", title: "Tokens & accounting", folds: U, children: [
        /* @__PURE__ */ f.jsx("p", { className: "eyebrow", children: "OBSERVED USAGE" }),
        /* @__PURE__ */ f.jsxs("dl", { className: "usage", children: [
          /* @__PURE__ */ f.jsxs("div", { children: [
            /* @__PURE__ */ f.jsx("dt", { children: "Input tokens" }),
            /* @__PURE__ */ f.jsx("dd", { id: "input-tokens", children: Vl(o.usage.inputTokens) })
          ] }),
          /* @__PURE__ */ f.jsxs("div", { children: [
            /* @__PURE__ */ f.jsx("dt", { children: "Output tokens" }),
            /* @__PURE__ */ f.jsx("dd", { id: "output-tokens", children: Vl(o.usage.outputTokens) })
          ] }),
          /* @__PURE__ */ f.jsxs("div", { children: [
            /* @__PURE__ */ f.jsx("dt", { children: "Requests with usage" }),
            /* @__PURE__ */ f.jsxs("dd", { children: [
              Vl(o.usage.knownRequests),
              " known / ",
              Vl(o.usage.unknownRequests),
              " unknown"
            ] })
          ] }),
          /* @__PURE__ */ f.jsxs("div", { children: [
            /* @__PURE__ */ f.jsx("dt", { children: "Nominal USD estimate" }),
            /* @__PURE__ */ f.jsx("dd", { children: o.usage.costUsd === null ? "Unknown / not an invoice" : `$${o.usage.costUsd.toFixed(4)}` })
          ] })
        ] }),
        /* @__PURE__ */ f.jsx("p", { className: "micro", children: "Known ledger usage only; missing values are not zero. Copilot uses allowance/credits, not Azure token prices. SDK retries may add inference calls." })
      ] })
    ] }),
    /* @__PURE__ */ f.jsxs(Xt, { id: "token-breakdown", title: "Tokens and performance by model and condition", folds: U, children: [
      /* @__PURE__ */ f.jsx("p", { className: "eyebrow", children: "WHOLE-EXECUTION USAGE" }),
      /* @__PURE__ */ f.jsx("h3", { children: "Unique generation usage by model" }),
      /* @__PURE__ */ f.jsx("p", { className: "micro", children: "All cloud/IaC targets. Each saved generation is counted once, including each shared initial candidate once. Missing usage is unknown, not zero. Token totals above and below are observed subtotals when usage is incomplete." }),
      /* @__PURE__ */ f.jsx(yn, { caption: "Unique execution token usage by model", bodyId: "model-token-rows", headings: ["Model", "Requests", "Input tokens", "Output tokens", "Total tokens", "Usage coverage", "Generation time"], children: o.usage.byModel.map((N) => /* @__PURE__ */ f.jsxs("tr", { children: [
        /* @__PURE__ */ f.jsx("td", { children: N.model }),
        /* @__PURE__ */ f.jsx("td", { children: Vl(N.requests) }),
        /* @__PURE__ */ f.jsx("td", { children: Vl(N.inputTokens) }),
        /* @__PURE__ */ f.jsx("td", { children: Vl(N.outputTokens) }),
        /* @__PURE__ */ f.jsx("td", { children: Vl(N.totalTokens) }),
        /* @__PURE__ */ f.jsxs("td", { children: [
          Vl(N.knownRequests),
          " known / ",
          Vl(N.unknownRequests),
          " unknown"
        ] }),
        /* @__PURE__ */ f.jsx("td", { children: hn(N.generationSeconds) })
      ] }, N.model)) }),
      /* @__PURE__ */ f.jsx("h3", { children: "Workflow-attributed usage by model and condition" }),
      /* @__PURE__ */ f.jsx("p", { className: "micro", children: "Completed workflows across all targets. Each condition includes its shared initial candidate. Do not sum these rows as an execution or billing total. Mean elapsed includes generation, SDK overhead and validation. Copilot dollar costs are unknown; tokens are a usage measure, not an invoice." }),
      /* @__PURE__ */ f.jsx(yn, { caption: "Workflow-attributed tokens and performance by model and condition", bodyId: "condition-token-rows", headings: ["Model", "Condition", "Workflows", "Input tokens", "Output tokens", "Total tokens", "Usage coverage", "Mean elapsed"], children: o.usage.byModelCondition.map((N) => /* @__PURE__ */ f.jsxs("tr", { children: [
        /* @__PURE__ */ f.jsx("td", { children: N.model }),
        /* @__PURE__ */ f.jsx("td", { children: Ne[N.arm] }),
        /* @__PURE__ */ f.jsx("td", { children: Vl(N.workflows) }),
        /* @__PURE__ */ f.jsx("td", { children: Vl(N.inputTokens) }),
        /* @__PURE__ */ f.jsx("td", { children: Vl(N.outputTokens) }),
        /* @__PURE__ */ f.jsx("td", { children: Vl(N.totalTokens) }),
        /* @__PURE__ */ f.jsxs("td", { children: [
          Vl(N.knownRequests),
          " known / ",
          Vl(N.unknownRequests),
          " unknown"
        ] }),
        /* @__PURE__ */ f.jsx("td", { children: hn(N.meanElapsedSeconds) })
      ] }, `${N.model}/${N.arm}`)) })
    ] }),
    /* @__PURE__ */ f.jsxs(Xt, { id: "workflows", title: "Completed workflows", folds: U, children: [
      /* @__PURE__ */ f.jsxs("div", { className: "section-heading", children: [
        /* @__PURE__ */ f.jsx("p", { className: "eyebrow", children: "ARTIFACT-LEVEL RESULTS" }),
        /* @__PURE__ */ f.jsxs("div", { className: "filters", children: [
          /* @__PURE__ */ f.jsxs("label", { htmlFor: "scenario-filter", children: [
            "Scenario",
            /* @__PURE__ */ f.jsxs("select", { id: "scenario-filter", value: M, onChange: (N) => q(N.target.value), children: [
              /* @__PURE__ */ f.jsx("option", { value: "", children: "All scenarios" }),
              o.scenarios.map((N) => /* @__PURE__ */ f.jsx("option", { children: N.scenario }, N.scenario))
            ] })
          ] }),
          /* @__PURE__ */ f.jsxs("label", { htmlFor: "outcome-filter", children: [
            "Outcome",
            /* @__PURE__ */ f.jsxs("select", { id: "outcome-filter", value: Q, onChange: (N) => C(N.target.value), children: [
              /* @__PURE__ */ f.jsx("option", { value: "", children: "All outcomes" }),
              /* @__PURE__ */ f.jsx("option", { value: "attention", children: "Needs attention" }),
              /* @__PURE__ */ f.jsx("option", { value: "passed", children: "Compiler/provider passed" }),
              /* @__PURE__ */ f.jsx("option", { value: "unassessed", children: "Awaiting human review" })
            ] })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ f.jsxs("p", { id: "row-count", className: "micro", children: [
        Rl.length,
        " saved condition workflows shown. Shared initial candidates are paired, not independent observations."
      ] }),
      /* @__PURE__ */ f.jsx(yn, { caption: "Saved outcomes and diagnostics for each condition workflow", bodyId: "trial-rows", className: "workflow-scroll", headings: ["Scenario / rep", "Model", "Condition", "Compile / validate", "Outcome / evidence"], children: Rl.map((N) => /* @__PURE__ */ f.jsxs("tr", { children: [
        /* @__PURE__ */ f.jsxs("td", { children: [
          N.scenario,
          " / ",
          N.repetition,
          /* @__PURE__ */ f.jsxs("span", { className: "micro", children: [
            " / ",
            N.variant ?? "original"
          ] })
        ] }),
        /* @__PURE__ */ f.jsx("td", { children: N.model }),
        /* @__PURE__ */ f.jsx("td", { children: Ne[N.arm] }),
        /* @__PURE__ */ f.jsx("td", { children: /* @__PURE__ */ f.jsx(Ys, { status: N.compilation }) }),
        /* @__PURE__ */ f.jsxs("td", { children: [
          /* @__PURE__ */ f.jsx(Ys, { status: N.accepted === null ? "Awaiting human review" : N.accepted ? "Accepted" : "Not accepted" }),
          /* @__PURE__ */ f.jsx("p", { className: "micro", children: N.explanation }),
          N.operationalError && /* @__PURE__ */ f.jsx("p", { className: "micro", children: "Operational error" }),
          /* @__PURE__ */ f.jsx("button", { type: "button", className: "explain-button", onClick: () => {
            U.setOpen("workflow-detail", !0), O({ run: o.run, trial: String(N.trialIndex), arm: N.arm });
          }, children: "Explain outcome" })
        ] })
      ] }, `${N.trialIndex}/${N.arm}`)) })
    ] }),
    !!tl.length && /* @__PURE__ */ f.jsx(Xt, { id: "warnings", title: "Data availability warnings", folds: U, className: "notice", children: tl.map((N) => /* @__PURE__ */ f.jsx("p", { children: N }, N)) }),
    A && /* @__PURE__ */ f.jsx(Xt, { id: "workflow-detail", title: "Workflow outcome explanation", folds: U, children: /* @__PURE__ */ f.jsx(qy, { selection: A, onClose: () => O(null) }) }),
    /* @__PURE__ */ f.jsxs(Xt, { id: "saved-evidence", title: "Saved evidence", className: "panel footer", folds: U, children: [
      /* @__PURE__ */ f.jsxs("p", { id: "run-path", className: "micro mono", children: [
        "results/",
        o.run
      ] }),
      /* @__PURE__ */ f.jsxs("nav", { "aria-label": "Download saved evidence", children: [
        /* @__PURE__ */ f.jsx("a", { href: "/api/download/manifest", download: !0, children: "Manifest" }),
        /* @__PURE__ */ f.jsx("a", { href: "/api/download/calls", download: !0, children: "Call ledger" }),
        /* @__PURE__ */ f.jsx(
          "a",
          {
            id: "summary-link",
            href: "/api/download/summary",
            download: !0,
            "aria-disabled": !o.summaryAvailable,
            tabIndex: o.summaryAvailable ? 0 : -1,
            onClick: (N) => {
              o.summaryAvailable || N.preventDefault();
            },
            children: o.summaryAvailable ? "Final summary" : sl ? "Summary pending" : "No final summary"
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ f.jsx(Xt, { id: "best-condition", title: "Best condition for selected models", folds: U, children: /* @__PURE__ */ f.jsx(Hy, { snapshot: o, state: x }) }),
    /* @__PURE__ */ f.jsx("p", { className: "footnote", children: 'Polling reads local artifacts only. A recorded "started" status is not a process heartbeat. Preliminary differences are not significance tests.' })
  ] });
}
const Gy = { models: "", targets: "", scenarios: "", repetitions: "1", max_iterations: "5", random_seed: "1729", max_tokens: "12000", robustness_variants: "0" };
function wy(o) {
  return {
    models: o.models.join(", "),
    targets: o.targets.join(", "),
    scenarios: o.scenarios.join(", "),
    repetitions: String(o.repetitions),
    max_iterations: String(o.max_iterations),
    random_seed: String(o.random_seed),
    max_tokens: String(o.max_tokens),
    robustness_variants: String(o.robustness_variants ?? 0)
  };
}
const Xy = [
  { key: "models", id: "run-models", label: "Models (comma-separated)" },
  { key: "targets", id: "run-targets", label: "Cloud / IaC targets (comma-separated)" },
  { key: "scenarios", id: "run-scenarios", label: "Scenarios (comma-separated)" },
  { key: "repetitions", id: "run-repetitions", label: "Repetitions", numeric: !0, min: 1 },
  { key: "max_iterations", id: "run-iterations", label: "Attempt budget per arm", numeric: !0, min: 1 },
  { key: "random_seed", id: "run-seed", label: "Schedule / robustness seed", numeric: !0 },
  { key: "robustness_variants", id: "run-robustness", label: "Randomized variants per scenario (0 disables; prepare bundles first)", numeric: !0, min: 0 },
  { key: "max_tokens", id: "run-tokens", label: "Maximum output tokens", numeric: !0, min: 1 }
];
function Qy({ control: o, selectedRun: U, refresh: z }) {
  const [d, X] = k.useState(o.parameters?.operation ?? "new"), [q, Q] = k.useState(o.defaultConfig ?? o.configs[0]?.config ?? ""), [C, A] = k.useState(Gy), [O, x] = k.useState(o.parameters?.login ?? !1), [g, M] = k.useState(null), [B, sl] = k.useState(!1), [vl, tl] = k.useState(!1), [Rl, Ol] = k.useState(!1), [ct, N] = k.useState(""), [Nl, Zl] = k.useState([]), [I, L] = k.useState(!1), Cl = k.useRef(null), Bl = k.useRef(0), Kl = k.useRef(!0), Ml = U ?? o.parameters?.source_run, Jl = k.useRef(o.configs);
  Jl.current = o.configs;
  const Il = k.useRef(o.parameters);
  function al() {
    Bl.current++, M(null), sl(!1);
  }
  k.useEffect(() => {
    const D = new AbortController();
    al(), N(""), Zl([]), Cl.current?.abort(), L(!1);
    async function bl() {
      tl(!0);
      try {
        let m;
        if (d === "new") {
          const w = Jl.current.find((V) => V.config === q);
          if (!w) throw new Error("Select an available configuration.");
          m = w;
        } else {
          if (!Ml) throw new Error("Select an execution in Monitor first.");
          m = await Sn("/api/settings", { source_run: Ml }, D.signal);
        }
        if (D.signal.aborted) return;
        const _ = wy(m);
        Kl.current && Il.current?.scenarios && (_.scenarios = Il.current.scenarios.join(", ")), Kl.current && Il.current?.models && (_.models = Il.current.models.join(", ")), Kl.current = !1, A(_);
      } catch (m) {
        D.signal.aborted || N(Pe(m));
      } finally {
        D.signal.aborted || tl(!1);
      }
    }
    return bl(), () => {
      D.abort(), Cl.current?.abort(), Cl.current = null;
    };
  }, [d, q, d === "new" ? null : Ml]);
  function R() {
    const D = { operation: d, login: O, ...d === "new" ? { config: q } : { source_run: Ml } }, bl = (m) => m.split(",").map((_) => _.trim()).filter(Boolean);
    return d !== "resume" && Object.assign(D, {
      models: bl(C.models),
      targets: bl(C.targets),
      scenarios: bl(C.scenarios),
      repetitions: Number(C.repetitions),
      max_iterations: Number(C.max_iterations),
      random_seed: Number(C.random_seed),
      max_tokens: Number(C.max_tokens),
      robustness_variants: Number(C.robustness_variants)
    }), D;
  }
  const K = !!g?.execution_blockers?.length, J = !!g && !K && B && !Rl && !vl && !I && o.job?.status !== "running";
  async function Sl() {
    const D = new AbortController();
    Cl.current = D;
    const bl = Bl.current;
    L(!0), Zl([]), N("");
    try {
      const m = await Sn("/api/models", {
        operation: d,
        login: O,
        ...d === "new" ? { config: q } : { source_run: Ml }
      }, D.signal);
      !D.signal.aborted && Bl.current === bl && Zl(m.models);
    } catch (m) {
      !D.signal.aborted && Bl.current === bl && N(Pe(m));
    } finally {
      Cl.current === D && L(!1);
    }
  }
  async function rl() {
    al();
    const D = Bl.current;
    Ol(!0), N("");
    try {
      const bl = await Sn("/api/plan", R());
      Bl.current === D && M(bl);
    } catch (bl) {
      N(Pe(bl));
    } finally {
      Ol(!1);
    }
  }
  async function pt() {
    if (!(!J || !g)) {
      Ol(!0), N("");
      try {
        await Sn("/api/start", { plan_id: g.plan_id, confirmed: B }), al(), await z();
      } catch (D) {
        N(Pe(D));
      } finally {
        Ol(!1);
      }
    }
  }
  return /* @__PURE__ */ f.jsxs(f.Fragment, { children: [
    /* @__PURE__ */ f.jsxs("form", { id: "run-form", onSubmit: (D) => {
      D.preventDefault(), rl();
    }, children: [
      /* @__PURE__ */ f.jsxs("fieldset", { className: "runner-fields", disabled: Rl || vl, children: [
        /* @__PURE__ */ f.jsxs("div", { className: "parameter-grid", children: [
          /* @__PURE__ */ f.jsxs("label", { htmlFor: "run-config", children: [
            "Configuration",
            /* @__PURE__ */ f.jsx(
              "select",
              {
                id: "run-config",
                value: q,
                disabled: d !== "new",
                onChange: (D) => {
                  al(), Q(D.target.value);
                },
                children: o.configs.map((D) => /* @__PURE__ */ f.jsx("option", { value: D.config, children: D.config }, D.config))
              }
            )
          ] }),
          /* @__PURE__ */ f.jsxs("label", { htmlFor: "run-operation", children: [
            "Operation",
            /* @__PURE__ */ f.jsxs("select", { id: "run-operation", value: d, onChange: (D) => {
              const bl = D.target.value;
              (bl === "new" || bl === "resume" || bl === "full-rerun") && (al(), X(bl));
            }, children: [
              /* @__PURE__ */ f.jsx("option", { value: "new", children: "New experiment" }),
              /* @__PURE__ */ f.jsx("option", { value: "resume", children: "Resume selected execution" }),
              /* @__PURE__ */ f.jsx("option", { value: "full-rerun", children: "Full rerun of selected execution" })
            ] })
          ] }),
          Xy.map((D) => /* @__PURE__ */ f.jsxs("label", { htmlFor: D.id, children: [
            D.label,
            /* @__PURE__ */ f.jsx(
              "input",
              {
                id: D.id,
                required: !0,
                disabled: d === "resume",
                type: D.numeric ? "number" : "text",
                min: D.min,
                value: C[D.key],
                onChange: (bl) => {
                  al(), A({ ...C, [D.key]: bl.target.value });
                }
              }
            )
          ] }, D.key))
        ] }),
        /* @__PURE__ */ f.jsx("button", { type: "button", disabled: d === "resume" || I, onClick: () => {
          Sl();
        }, children: I ? "Discovering Copilot models..." : "Discover Copilot models (no generation)" }),
        /* @__PURE__ */ f.jsx("p", { className: "micro", children: "Discovery uses your authenticated Copilot account and sends no generation request. Select one or more models below, or retain manually entered IDs. Resume keeps its frozen model list." }),
        Nl.length > 0 && /* @__PURE__ */ f.jsxs("div", { children: [
          /* @__PURE__ */ f.jsx("label", { htmlFor: "run-available-models", children: "Available Copilot models" }),
          /* @__PURE__ */ f.jsx(
            "select",
            {
              id: "run-available-models",
              multiple: !0,
              size: Math.min(8, Nl.length),
              value: C.models.split(",").map((D) => D.trim()).filter(Boolean),
              disabled: d === "resume",
              onChange: (D) => {
                al(), A({ ...C, models: Array.from(D.currentTarget.selectedOptions, (bl) => bl.value).join(", ") });
              },
              children: Nl.map((D) => /* @__PURE__ */ f.jsx("option", { value: D, children: D }, D))
            }
          ),
          /* @__PURE__ */ f.jsx("p", { className: "micro", children: "Use Ctrl/Cmd or Shift to select multiple models. Discovery never substitutes a configured model." }),
          C.models.split(",").map((D) => D.trim()).filter((D) => D && !Nl.includes(D)).length > 0 && /* @__PURE__ */ f.jsx("p", { role: "status", children: "Some configured IDs are not in the discovered list. Edit or select models; unavailable IDs will block execution." })
        ] }),
        /* @__PURE__ */ f.jsx("p", { id: "run-source", className: "micro", children: d === "new" ? "Output: results/ui-runs (new directory for each execution)." : `Source: ${Ml ?? "Select an execution in Monitor first."}` }),
        /* @__PURE__ */ f.jsx("p", { className: "micro", children: "Resume keeps the frozen parameters and completed paired trials. Incomplete trajectories are archived and retried from their shared initial candidate, not continued mid-conversation. Legacy executions without managed checkpoints require a full rerun." }),
        /* @__PURE__ */ f.jsxs("label", { className: "toggle", children: [
          /* @__PURE__ */ f.jsx("input", { id: "run-login", type: "checkbox", checked: O, onChange: (D) => {
            al(), x(D.target.checked);
          } }),
          " Allow browser sign-in if cached Copilot authentication is unavailable"
        ] }),
        /* @__PURE__ */ f.jsx("button", { id: "preview-run", type: "submit", disabled: I, children: "Preview plan (no model calls)" })
      ] }),
      g && /* @__PURE__ */ f.jsxs("div", { id: "run-preview", className: "notice", children: [
        g.completed,
        " completed / ",
        g.total,
        " planned paired trials. At most ",
        g.maximum_new_generation_requests,
        " new generation requests; ",
        g.workflows,
        " remaining workflows. Targets: ",
        g.targets.join(", "),
        ". ",
        g.note,
        g.scenario_count !== void 0 && g.implementation_count !== void 0 && /* @__PURE__ */ f.jsxs("p", { children: [
          g.scenario_count,
          " scenario definitions reused across ",
          g.implementation_count,
          " supported scenario/target pairs. Models and repetitions are separate execution dimensions."
        ] }),
        g.scenario_target_matrix && /* @__PURE__ */ f.jsxs("details", { className: "implementation-matrix", children: [
          /* @__PURE__ */ f.jsx("summary", { children: "Scenario / cloud / IaC method matrix" }),
          /* @__PURE__ */ f.jsx(yn, { caption: "Scenario implementations by cloud and IaC method", headings: ["Scenario", "Cloud", "IaC method", "Target binding"], children: g.scenario_target_matrix.map((D) => /* @__PURE__ */ f.jsxs("tr", { children: [
            /* @__PURE__ */ f.jsx("td", { children: D.scenario_id }),
            /* @__PURE__ */ f.jsx("td", { children: D.cloud }),
            /* @__PURE__ */ f.jsx("td", { children: D.method }),
            /* @__PURE__ */ f.jsx("td", { children: D.target })
          ] }, `${D.scenario_id}/${D.target}`)) })
        ] }),
        !!g.skipped_variants.length && /* @__PURE__ */ f.jsxs("p", { children: [
          "Unsupported combinations excluded: ",
          g.skipped_variants.map((D) => `${D.intent} / ${D.target}: ${D.reason}`).join("; ")
        ] }),
        K && /* @__PURE__ */ f.jsxs("p", { children: [
          "Execution blocked: ",
          g.execution_blockers.join(" ")
        ] })
      ] }),
      /* @__PURE__ */ f.jsxs("label", { className: "toggle", children: [
        /* @__PURE__ */ f.jsx(
          "input",
          {
            id: "confirm-paid",
            type: "checkbox",
            checked: B,
            disabled: !g || K || Rl,
            onChange: (D) => sl(D.target.checked)
          }
        ),
        " I authorize the previewed model calls and any additional interrupted-trial retries."
      ] }),
      /* @__PURE__ */ f.jsx("button", { id: "start-run", type: "button", disabled: !J, onClick: () => {
        pt();
      }, children: "Start previewed execution" })
    ] }),
    ct && /* @__PURE__ */ f.jsx("div", { id: "run-error", className: "notice error", role: "alert", children: ct })
  ] });
}
function Vy({ control: o, selectedRun: U, refresh: z }) {
  const d = o?.enabled ? o.job : null;
  return /* @__PURE__ */ f.jsxs("section", { id: "runner", className: "panel", "aria-label": "Static experiment runner", children: [
    /* @__PURE__ */ f.jsx("p", { className: "eyebrow", children: "STATIC EXPERIMENTS ONLY" }),
    /* @__PURE__ */ f.jsx("h2", { children: "Run, resume or rerun" }),
    /* @__PURE__ */ f.jsx("p", { children: "Model calls consume your provider allowance. Cloud deployment is never enabled here." }),
    /* @__PURE__ */ f.jsx("p", { className: "micro", children: "Keep this dashboard open during execution. Closing its canvas or stopping its CLI server interrupts the managed worker; saved paired trials remain resumable." }),
    o ? o.enabled ? /* @__PURE__ */ f.jsxs(f.Fragment, { children: [
      !!o.warnings?.length && /* @__PURE__ */ f.jsx("div", { id: "runner-warnings", className: "notice", children: o.warnings.join("; ") }),
      /* @__PURE__ */ f.jsx(Qy, { control: o, selectedRun: U, refresh: z })
    ] }) : /* @__PURE__ */ f.jsxs("div", { id: "runner-unavailable", className: "notice", children: [
      "Execution controls are unavailable. Start the project with ",
      /* @__PURE__ */ f.jsx("code", { children: "python main.py --ui" }),
      "."
    ] }) : /* @__PURE__ */ f.jsx("p", { role: "status", children: "Loading execution controls..." }),
    /* @__PURE__ */ f.jsx("p", { id: "job-status", role: "status", "aria-live": "polite", children: d ? `Execution ${d.status}${d.run ? ` / ${d.run}` : ""}${d.message ? `: ${d.message}` : ""}` : "No execution started by this dashboard." })
  ] });
}
function Zy(o) {
  const [U, z] = k.useState(null), [d, X] = k.useState([]), [q, Q] = k.useState(null), [C, A] = k.useState(""), [O, x] = k.useState(""), [g, M] = k.useState(!1), B = k.useRef(!1), sl = k.useRef(!1), vl = k.useRef(""), tl = k.useRef(""), Rl = k.useRef(0), Ol = k.useRef(null), ct = k.useRef(null), N = k.useCallback(async () => {
    if (sl.current || !B.current) return;
    sl.current = !0, M(!0);
    const L = new AbortController();
    ct.current = L;
    try {
      const Cl = () => {
        const al = new URLSearchParams();
        return vl.current && al.set("target", vl.current), tl.current && al.set("variant", tl.current), `/api/state${al.size ? `?${al}` : ""}`;
      }, [Bl, Kl, Ml] = await Promise.all([
        gn("/api/runs", { signal: L.signal }),
        gn(Cl(), { signal: L.signal }),
        gn("/api/control", { signal: L.signal }).then((al) => (L.signal.aborted || (Q(al), x("")), al), (al) => (L.signal.aborted || x(Pe(al)), null))
      ]);
      if (L.signal.aborted) return;
      let Jl = Kl;
      const Il = Ml?.enabled ? Ml.job : null;
      if (Il?.run && Ol.current !== Il.id && (await Sn("/api/select", { run: Il.run }, L.signal), vl.current = "", tl.current = "", Jl = await gn("/api/state", { signal: L.signal }), Ol.current = Il.id), L.signal.aborted) return;
      X(Bl), z(Jl), vl.current = Jl.run === null ? "" : Jl.target, tl.current = Jl.run === null ? "" : Jl.variant ?? "original", A(""), Rl.current = 0;
    } catch (Cl) {
      L.signal.aborted || (Rl.current++, A(`${Pe(Cl)} Previous snapshot retained if available; it may be stale. Retry ${Rl.current}; automatic refresh will try again.`));
    } finally {
      sl.current = !1, B.current && M(!1);
    }
  }, []);
  k.useEffect(() => (B.current = !0, N(), () => {
    B.current = !1, ct.current?.abort();
  }), [N]), k.useEffect(() => {
    const L = setInterval(() => {
      o && N();
    }, 5e3), Cl = () => {
      document.hidden || N();
    };
    return document.addEventListener("visibilitychange", Cl), () => {
      clearInterval(L), document.removeEventListener("visibilitychange", Cl);
    };
  }, [o, N]);
  async function Nl(L) {
    if (!sl.current) {
      sl.current = !0, M(!0);
      try {
        await Sn("/api/select", { run: L }), vl.current = "", tl.current = "";
      } catch (Cl) {
        A(Pe(Cl));
        return;
      } finally {
        sl.current = !1, B.current && M(!1);
      }
      await N();
    }
  }
  async function Zl(L) {
    sl.current || (vl.current = L, await N());
  }
  async function I(L) {
    sl.current || (tl.current = L, await N());
  }
  return { snapshot: U, runs: d, control: q, error: C, controlError: O, busy: g, refresh: N, selectRun: Nl, selectTarget: Zl, selectVariant: I };
}
function Ly() {
  const [o, U] = k.useState(!0), [z, d] = k.useState("monitor"), [X, q] = k.useState({}), Q = k.useCallback((B, sl) => q((vl) => vl[B] === sl ? vl : { ...vl, [B]: sl }), []), C = { states: X, setOpen: Q }, A = Zy(o), O = A.snapshot?.run ? A.snapshot : null, x = O?.status === "started", g = A.error ? "Disconnected / status unknown" : A.snapshot ? O ? x ? "Recorded as running" : O.status.replaceAll("_", " ") : "No runs" : "Connecting";
  function M(B) {
    q(Object.fromEntries(By.map((sl) => [sl, B])));
  }
  return /* @__PURE__ */ f.jsxs(f.Fragment, { children: [
    /* @__PURE__ */ f.jsxs("header", { className: "topbar", children: [
      /* @__PURE__ */ f.jsxs("div", { className: "brand", children: [
        /* @__PURE__ */ f.jsx("span", { className: "brand-mark", "aria-hidden": "true", children: "N" }),
        /* @__PURE__ */ f.jsxs("span", { children: [
          "NETWORK LAB ",
          /* @__PURE__ */ f.jsx("span", { className: "muted", children: "/ STUDIES" })
        ] })
      ] }),
      /* @__PURE__ */ f.jsx("span", { id: "mode-label", className: "readonly", children: A.control?.enabled ? "STATIC STUDY WORKSPACE" : "READ-ONLY OBSERVATORY" })
    ] }),
    /* @__PURE__ */ f.jsxs("main", { children: [
      /* @__PURE__ */ f.jsxs("section", { className: "heading", children: [
        /* @__PURE__ */ f.jsxs("div", { children: [
          /* @__PURE__ */ f.jsx("p", { className: "eyebrow", children: "CLOUD NETWORK SIMULATOR" }),
          /* @__PURE__ */ f.jsx("h1", { children: "Execution monitor" }),
          /* @__PURE__ */ f.jsx("p", { className: "intro", children: "From generated infrastructure to measurable outcomes." })
        ] }),
        /* @__PURE__ */ f.jsxs("div", { className: "refresh-controls", children: [
          /* @__PURE__ */ f.jsxs("label", { className: "toggle", children: [
            /* @__PURE__ */ f.jsx(
              "input",
              {
                id: "auto-refresh",
                type: "checkbox",
                checked: o,
                onChange: (B) => U(B.target.checked)
              }
            ),
            " Auto-refresh / 5s"
          ] }),
          /* @__PURE__ */ f.jsx("button", { id: "refresh", type: "button", disabled: A.busy, onClick: () => {
            A.refresh();
          }, children: "Refresh now" })
        ] })
      ] }),
      /* @__PURE__ */ f.jsxs("nav", { className: "tabs", "aria-label": "Study workspace", children: [
        /* @__PURE__ */ f.jsx("button", { id: "monitor-tab", type: "button", "aria-pressed": z === "monitor", onClick: () => d("monitor"), children: "Monitor" }),
        /* @__PURE__ */ f.jsx("button", { id: "run-tab", type: "button", "aria-pressed": z === "runner", onClick: () => d("runner"), children: "Run / rerun" })
      ] }),
      A.controlError && /* @__PURE__ */ f.jsxs("div", { className: "notice error", role: "alert", children: [
        "Execution controls could not be refreshed: ",
        A.controlError
      ] }),
      /* @__PURE__ */ f.jsx("div", { hidden: z !== "runner", children: /* @__PURE__ */ f.jsx(Vy, { control: A.control, selectedRun: O?.run ?? null, refresh: A.refresh }) }),
      /* @__PURE__ */ f.jsxs("div", { id: "monitor-view", hidden: z !== "monitor", children: [
        /* @__PURE__ */ f.jsxs("div", { className: "collapse-controls", children: [
          /* @__PURE__ */ f.jsx("button", { id: "expand-monitor", type: "button", onClick: () => M(!0), children: "Expand all sections" }),
          /* @__PURE__ */ f.jsx("button", { id: "collapse-monitor", type: "button", onClick: () => M(!1), children: "Collapse all sections" })
        ] }),
        /* @__PURE__ */ f.jsxs(Xt, { id: "execution-selection", title: "Execution selection", className: "run-controls panel", folds: C, children: [
          /* @__PURE__ */ f.jsxs("label", { className: "run-picker", htmlFor: "run-select", children: [
            "Execution",
            /* @__PURE__ */ f.jsxs(
              "select",
              {
                id: "run-select",
                value: O?.run ?? "",
                disabled: A.busy,
                onChange: (B) => {
                  A.selectRun(B.target.value);
                },
                children: [
                  !A.runs.length && /* @__PURE__ */ f.jsx("option", { value: "", children: A.snapshot ? "No executions" : "Loading executions..." }),
                  A.runs.map((B) => /* @__PURE__ */ f.jsxs("option", { value: B.run, children: [
                    B.run,
                    " / ",
                    B.error ? `unreadable: ${B.error}` : `${B.completed}/${B.total} ${B.status}`
                  ] }, B.run))
                ]
              }
            )
          ] }),
          /* @__PURE__ */ f.jsxs("label", { htmlFor: "target-filter", children: [
            "Cloud / IaC target",
            /* @__PURE__ */ f.jsx(
              "select",
              {
                id: "target-filter",
                value: O?.target ?? "",
                disabled: A.busy || !O,
                onChange: (B) => {
                  A.selectTarget(B.target.value);
                },
                children: O?.targets.map((B) => /* @__PURE__ */ f.jsx("option", { children: B }, B))
              }
            )
          ] }),
          !!O?.variants && O.variants.length > 1 && /* @__PURE__ */ f.jsxs("label", { htmlFor: "variant-filter", children: [
            "Prompt variant",
            /* @__PURE__ */ f.jsx(
              "select",
              {
                id: "variant-filter",
                value: O.variant ?? "original",
                disabled: A.busy,
                onChange: (B) => {
                  A.selectVariant(B.target.value);
                },
                children: O.variants.map((B) => /* @__PURE__ */ f.jsx("option", { children: B }, B))
              }
            )
          ] }),
          /* @__PURE__ */ f.jsxs("div", { children: [
            /* @__PURE__ */ f.jsx("span", { id: "run-status", className: `badge ${A.error ? "bad" : x ? "running" : O?.status === "completed" ? "good" : "neutral"}`, children: g }),
            /* @__PURE__ */ f.jsx("p", { id: "updated", className: "micro", role: "status", "aria-live": "polite", children: O ? `Artifact updated ${new Date(O.updatedAt).toLocaleTimeString()}; refreshed ${new Date(O.observedAt).toLocaleTimeString()}` : "Reading saved artifacts..." })
          ] })
        ] }),
        A.error && /* @__PURE__ */ f.jsx("div", { id: "error", className: "notice error", role: "alert", children: A.error }),
        A.snapshot?.run === null && /* @__PURE__ */ f.jsx("div", { id: "empty", className: "notice", children: "No executions found. Run a controlled study to see its saved progress here." }),
        O && /* @__PURE__ */ f.jsx(Yy, { snapshot: O, folds: C }, O.run)
      ] })
    ] })
  ] });
}
const zv = document.getElementById("root");
if (!zv) throw new Error("The study dashboard root element is missing.");
Dy.createRoot(zv).render(/* @__PURE__ */ f.jsx(Ly, {}));
