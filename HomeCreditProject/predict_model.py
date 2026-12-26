
"""
Fast inference for the trained Home Credit LightGBM ensemble.

This file DOES NOT retrain the model.
It loads the 10 saved fold models and uses the post-training
feature cache created by prepare_demo.py.
"""

import os
import json
import pickle
import glob

import numpy as np
import pandas as pd
import lightgbm as lgb


# ============================================================
# PATHS
# ============================================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

MODEL_DIR = os.path.join(BASE_DIR, "models")
ARTIFACTS_DIR = os.path.join(BASE_DIR, "artifacts")

FEATURE_FILE = os.path.join(
    ARTIFACTS_DIR,
    "demo_features.pkl"
)

FEATURE_COLUMNS_FILE = os.path.join(
    ARTIFACTS_DIR,
    "feature_columns.pkl"
)

FEATURE_MAP_FILE = os.path.join(
    ARTIFACTS_DIR,
    "feature_name_map.json"
)

APPLICANTS_FILE = os.path.join(
    ARTIFACTS_DIR,
    "demo_applicants.csv"
)


# ============================================================
# CREDIT SCORE
# ============================================================

def credit_score(default_probability: float) -> int:
    """
    Convert model default probability into a project credit score.

    Score:
        300 = highest risk
        900 = lowest risk

    IMPORTANT:
    This is a project-defined score based on the ML model.
    It is NOT an official CIBIL/Experian score.
    """

    p = float(
        np.clip(
            default_probability,
            0.000001,
            0.999999
        )
    )

    # Probability -> odds
    odds = (1.0 - p) / p

    # Odds-based score conversion
    score = 600.0 + 50.0 * np.log2(
        odds / 4.0
    )

    # Keep score inside 300-900
    score = np.clip(
        round(score),
        300,
        900
    )

    return int(score)


# ============================================================
# RISK LEVEL
# ============================================================

def risk_band(score: int) -> str:

    if score >= 800:
        return "Excellent"

    if score >= 750:
        return "Good"

    if score >= 700:
        return "Fair"

    if score >= 600:
        return "Moderate"

    return "High Risk"


# ============================================================
# MAIN PREDICTOR
# ============================================================

class HomeCreditPredictor:

    def __init__(self):

        # ----------------------------------------------------
        # Check required files
        # ----------------------------------------------------

        required = [
            FEATURE_FILE,
            FEATURE_COLUMNS_FILE,
            FEATURE_MAP_FILE,
            APPLICANTS_FILE
        ]

        missing = [
            path
            for path in required
            if not os.path.exists(path)
        ]

        if missing:

            raise FileNotFoundError(
                "Missing demo artifacts.\n"
                "Run: python prepare_demo.py\n\n"
                "Missing:\n"
                + "\n".join(missing)
            )

        # ----------------------------------------------------
        # Load feature matrix
        # ----------------------------------------------------

        with open(
            FEATURE_FILE,
            "rb"
        ) as f:

            self.X = pickle.load(f)

        # ----------------------------------------------------
        # Load feature column names
        # ----------------------------------------------------

        with open(
            FEATURE_COLUMNS_FILE,
            "rb"
        ) as f:

            self.feature_columns = pickle.load(f)

        # ----------------------------------------------------
        # Load feature name mapping
        # ----------------------------------------------------

        with open(
            FEATURE_MAP_FILE,
            "r",
            encoding="utf-8"
        ) as f:

            self.feature_map = json.load(f)

        # ----------------------------------------------------
        # Load applicant IDs
        # ----------------------------------------------------

        self.applicants = pd.read_csv(
            APPLICANTS_FILE,
            usecols=["SK_ID_CURR"],
        )

        # ----------------------------------------------------
        # Load LightGBM models (all 10 by default, or MAX_FOLDS if set for low-RAM hosts)
        # ----------------------------------------------------

        model_paths = sorted(
            glob.glob(
                os.path.join(
                    MODEL_DIR,
                    "lightgbm_fold_*.txt"
                )
            )
        )

        max_folds_cfg = globals().get("MAX_FOLDS")
        if max_folds_cfg is None:
            env_folds = os.getenv("MAX_ML_FOLDS", "").strip()
            if env_folds:
                max_folds_cfg = int(env_folds)

        if max_folds_cfg is not None:
            limit = max(1, int(max_folds_cfg))
            if not model_paths:
                raise FileNotFoundError(
                    f"No fold models found in {MODEL_DIR}."
                )
            model_paths = model_paths[:limit]
        elif len(model_paths) != 10:
            raise FileNotFoundError(
                f"Expected 10 saved fold models "
                f"in {MODEL_DIR}, "
                f"found {len(model_paths)}."
            )

        # Normalize CRLF→LF: Windows checkouts break LightGBM's text model parser.
        import gc

        self.models = []
        for path in model_paths:
            with open(path, "rb") as model_file:
                raw = model_file.read().replace(b"\r\n", b"\n")
            self.models.append(
                lgb.Booster(model_str=raw.decode("utf-8"))
            )
            del raw
        gc.collect()

        # ----------------------------------------------------
        # Safety check
        # ----------------------------------------------------

        model_features = (
            self.models[0].num_feature()
        )

        if model_features != len(
            self.feature_columns
        ):

            raise ValueError(
                f"Feature mismatch: "
                f"model expects {model_features}, "
                f"cache has {len(self.feature_columns)}."
            )

    # ========================================================
    # GET APPLICANT ROW
    # ========================================================

    def _row(
        self,
        applicant_id: int
    ) -> pd.DataFrame:

        applicant_id = int(
            applicant_id
        )

        ids = (
            self.applicants[
                "SK_ID_CURR"
            ]
            .astype(int)
            .values
        )

        matches = np.where(
            ids == applicant_id
        )[0]

        if len(matches) == 0:

            raise ValueError(
                f"SK_ID_CURR {applicant_id} "
                "was not found in the demo "
                "applicant cache."
            )

        row = self.X.iloc[
            [matches[0]]
        ][
            self.feature_columns
        ].copy()

        return row

    # ========================================================
    # PREDICTION
    # ========================================================

    def predict(
        self,
        applicant_id: int,
        explain: bool = False
    ) -> dict:
        """Predict for a given applicant ID using cached demo data.

        This method now delegates to ``_predict_row`` after fetching the row.
        """
        X_row = self._row(applicant_id)
        return self._predict_row(X_row, applicant_id, explain=explain)


    # ========================================================
    # SHAP EXPLANATION
    # ========================================================

    def explain(
        self,
        applicant_id: int,
        top_n: int = 8
    ) -> list:

        try:

            import shap

        except ImportError:

            return [
                {
                    "feature": "SHAP",
                    "error":
                        "Install SHAP with: "
                        "python -m pip install shap"
                }
            ]

        # ----------------------------------------------------
        # Get applicant row
        # ----------------------------------------------------

        X_row = self._row(
            applicant_id
        )

        # ----------------------------------------------------
        # IMPORTANT:
        # Convert every feature to float64.
        # This fixes the LightGBM/SHAP int64 error.
        # ----------------------------------------------------

        X_row = X_row.astype(
            np.float64
        )

        # Replace infinity values
        X_row = X_row.replace(
            [np.inf, -np.inf],
            np.nan
        )

        # ----------------------------------------------------
        # Store SHAP values
        # ----------------------------------------------------

        total = np.zeros(
            len(self.feature_columns),
            dtype=float
        )

        # ----------------------------------------------------
        # ----------------------------------------------------
        # Explain using all 10 models (fast native pred_contrib)
        # ----------------------------------------------------

        try:
            for model in self.models:
                contrib = model.predict(X_row, pred_contrib=True)
                total += contrib[0, :len(self.feature_columns)]
        except Exception:
            for model in self.models:
                explainer = shap.TreeExplainer(model)
                values = explainer.shap_values(X_row)
                if isinstance(values, list):
                    values = values[1]
                values = np.asarray(values)
                if values.ndim == 3:
                    values = values[:, :, 1]
                total += values[0]

        # Average across 10 models
        total /= len(self.models)

        # ----------------------------------------------------
        # Select strongest features
        # ----------------------------------------------------

        order = np.argsort(
            np.abs(total)
        )[::-1][:top_n]

        output = []

        for idx in order:

            safe_name = (
                self.feature_columns[idx]
            )

            impact = float(
                total[idx]
            )

            readable_name = (
                self.feature_map.get(
                    safe_name,
                    safe_name
                )
            )

            output.append(
                {
                    "feature":
                        readable_name,

                    "impact":
                        round(
                            impact,
                            6
                        ),

                    "direction":
                        (
                            "increases default risk"
                            if impact > 0
                            else
                            "reduces default risk"
                        )
                }
            )

        return output


# ============================================================
    def _predict_row(self, X_row: pd.DataFrame, applicant_id: int, explain: bool = False) -> dict:
        """Generate prediction dict from a DataFrame row.

        Parameters
        ----------
        X_row: pd.DataFrame
            Single-row DataFrame with feature columns.
        applicant_id: int
            The applicant's SK_ID_CURR.
        explain: bool, default False
            Whether to include SHAP explanations.
        """
        # Ensure float64 for LightGBM compatibility
        X_row = X_row.astype(np.float64)
        # Aggregate predictions from all models
        probs = [model.predict(X_row)[0] for model in self.models]
        default_probability = float(np.mean(probs))
        # Compute credit score and risk band
        credit = credit_score(default_probability)
        risk = risk_band(credit)
        result = {
            "SK_ID_CURR": applicant_id,
            "default_probability": default_probability,
            "default_probability_percent": round(default_probability * 100, 2),
            "credit_score": credit,
            "risk_level": risk,
            "model_version": "lightgbm-homecredit-10fold-v1",
        }
        if explain:
            result["shap"] = self.explain(applicant_id)
        return result

    def predict_from_dict(self, applicant_data: dict, explain: bool = False) -> dict:
        """Predict using a dictionary of raw applicant fields.
        For the demo dataset we have a pre‑engineered feature matrix (self.X)
        that aligns with the model. If the applicant ID exists in the demo
        cache, we fetch the prepared row via ``self._row`` – this guarantees
        that the exact same feature engineering (factorisation, NaN handling,
        etc.) is applied as during training. If the ID is not present, we
        fall back to the previous behaviour (re‑indexing the raw dict), which
        is useful when the real Supabase data is available.
        """
        applicant_id = int(applicant_data.get("SK_ID_CURR"))

        # Try to locate the applicant in the demo cache (fast path)
        try:
            # ``self._row`` returns a DataFrame with the correct feature columns
            row = self._row(applicant_id)
            return self._predict_row(row, applicant_id, explain=explain)
        except ValueError:
            # Not in demo cache → fall back to raw dict handling
            df = pd.DataFrame([applicant_data])
            df = df.reindex(columns=self.feature_columns)
            return self._predict_row(df, applicant_id, explain=explain)





# SINGLETON PREDICTOR
# ============================================================

_predictor = None


def get_predictor():

    global _predictor

    if _predictor is None:

        _predictor = (
            HomeCreditPredictor()
        )

    return _predictor


# ============================================================
# DIRECT TEST
# ============================================================

if __name__ == "__main__":

    predictor = get_predictor()

    # First applicant in demo cache
    sample_id = int(
        predictor.applicants.iloc[0][
            "SK_ID_CURR"
        ]
    )

    # Test prediction
    result = predictor.predict(
        sample_id,
        explain=False
    )

    print("\nPrediction Result:")
    print(result)

    print("\nActual Credit Score:")
    print(result["credit_score"])

    print("\nRisk Level:")
    print(result["risk_level"])
