import os
import io
import torch
import torch.nn as nn
import numpy as np
from torchvision import transforms, models
from PIL import Image, ImageOps

MODEL_PATH_8CLASS = r"C:\civic__careee\CivicCare ML Datasets\training_8class\best_model_8class.pt"
MODEL_PATH_4CLASS = r"C:\civic__careee\CivicCare ML Datasets\training\best_model.pt"

CLASS_NAMES_8 = [
    'road_damage',
    'garbage_waste',
    'fallen_tree',
    'street_light_electrical',
    'fire_smoke',
    'damaged_road_signs',
    'illegal_parking',
    'damaged_public_infrastructure'
]

CLASS_NAMES_4 = [
    'fallen_tree',
    'garbage_waste',
    'road_damage',
    'street_light_electrical'
]

SUPPORTED_CIVIC_CATEGORIES = [
    'Road Damage',
    'Garbage / Waste',
    'Street Light',
    'Electricity',
    'Public Safety',
    'Traffic'
]

MISSING_DATASET_CATEGORIES = [
    'Water Supply',
    'Drainage',
    'Sewage',
    'Public Transport'
]

CALIBRATION_TEMPERATURE = 1.20

data_transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
])

_model = None
_device = None
_class_names = []
_model_version = ""

def _log(msg: str):
    try:
        print(msg, flush=True)
    except OSError:
        pass

def get_model():
    global _model, _device, _class_names, _model_version
    if _model is not None:
        return _model, _device

    _device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

    # 1. Prioritize trained 8-class model
    if os.path.exists(MODEL_PATH_8CLASS):
        model_path = MODEL_PATH_8CLASS
        _class_names = CLASS_NAMES_8
        _model_version = "MobileNetV3-Large 8-Class (v2.1 Calibrated)"
    elif os.path.exists(MODEL_PATH_4CLASS):
        model_path = MODEL_PATH_4CLASS
        _class_names = CLASS_NAMES_4
        _model_version = "MobileNetV3-Large 4-Class (v1.0 Backup)"
    else:
        _log(f"[AI CLASSIFIER ERROR] No model checkpoint file found at {MODEL_PATH_8CLASS} or {MODEL_PATH_4CLASS}")
        return None, _device

    _log(f"[AI CLASSIFIER] Initializing {_model_version} from {model_path} on {_device}...")

    try:
        model = models.mobilenet_v3_large(weights=None)
        in_features = model.classifier[3].in_features
        model.classifier[3] = nn.Linear(in_features, len(_class_names))

        checkpoint = torch.load(model_path, map_location=_device)
        if isinstance(checkpoint, dict) and 'model_state_dict' in checkpoint:
            model.load_state_dict(checkpoint['model_state_dict'])
        else:
            model.load_state_dict(checkpoint)

        model.to(_device)
        model.eval()
        _model = model
        _log(f"[AI CLASSIFIER] Model successfully loaded ({len(_class_names)} classes) and ready for inference.")
        return _model, _device
    except Exception as e:
        _log(f"[AI CLASSIFIER ERROR] Failed to load model: {e}")
        return None, _device

# Eagerly load model on module import
get_model()

def analyze_image_bytes(image_bytes: bytes):
    model, device = get_model()
    if model is None:
        raise RuntimeError("AI image analysis service is currently unavailable. Please select category manually.")

    # 1. Parse Image and Correct EXIF Orientation
    try:
        raw_img = Image.open(io.BytesIO(image_bytes))
        img = ImageOps.exif_transpose(raw_img).convert("RGB")
    except Exception as e:
        raise ValueError(f"Invalid image file or format: {e}")

    # 2. Quality & Out-of-Distribution Robustness Filters
    gray = np.array(img.convert("L"), dtype=float)
    if gray.shape[0] > 2 and gray.shape[1] > 2:
        lap = (gray[:-2, 1:-1] + gray[2:, 1:-1] + gray[1:-1, :-2] + gray[1:-1, 2:] - 4 * gray[1:-1, 1:-1])
        lap_var = float(np.var(lap))
    else:
        lap_var = 0.0
    mean_brightness = float(np.mean(gray))

    arr = np.array(img, dtype=float)
    if arr.ndim == 3 and arr.shape[0] > 10 and arr.shape[1] > 10:
        diff_h = np.mean(np.abs(arr[1:, :] - arr[:-1, :]))
        diff_w = np.mean(np.abs(arr[:, 1:] - arr[:, :-1]))
        spatial_diff = float((diff_h + diff_w) / 2.0)
    else:
        spatial_diff = 0.0

    is_non_natural = bool(spatial_diff < 0.5 or spatial_diff > 35.0)
    is_blurry = bool(lap_var < 25.0 and not is_non_natural)
    is_low_light = bool(mean_brightness < 18.0)
    has_quality_issue = is_blurry or is_low_light or is_non_natural

    # 3. Model Inference with Temperature Scaling Calibration
    try:
        tensor = data_transform(img).unsqueeze(0).to(device)
        with torch.no_grad():
            logits = model(tensor)
            calibrated_logits = logits / CALIBRATION_TEMPERATURE
            probs = torch.softmax(calibrated_logits, dim=1)[0]
            raw_probs = torch.softmax(logits, dim=1)[0]

            top_idx = torch.argmax(probs).item()
            calibrated_conf = float(probs[top_idx].item() * 100.0)
            raw_conf = float(raw_probs[top_idx].item() * 100.0)
    except Exception as infer_err:
        raise RuntimeError(f"AI image analysis inference error: {str(infer_err)}")

    predicted_class = _class_names[top_idx]

    label_map = {
        "road_damage": "Road Damage",
        "garbage_waste": "Garbage / Waste",
        "street_light_electrical": "Street Light / Electrical",
        "fallen_tree": "Fallen Tree",
        "fire_smoke": "Fire / Smoke Hazard",
        "damaged_road_signs": "Damaged Road Sign",
        "illegal_parking": "Illegal Parking / Obstruction",
        "damaged_public_infrastructure": "Damaged Public Infrastructure"
    }

    category_map = {
        "road_damage": "Road Damage",
        "garbage_waste": "Garbage / Waste",
        "street_light_electrical": "Street Light",
        "fallen_tree": "Public Safety",
        "fire_smoke": "Public Safety",
        "damaged_public_infrastructure": "Public Safety",
        "damaged_road_signs": "Traffic",
        "illegal_parking": "Traffic"
    }

    formatted_label = label_map.get(predicted_class, predicted_class.replace('_', ' ').title())

    # 4. Multi-tier Classification Policy & Top Alternatives
    sorted_indices = torch.argsort(probs, descending=True).tolist()
    top_alternatives = []
    for idx in sorted_indices[1:]:
        p = round(float(probs[idx].item() * 100.0), 2)
        if p >= 5.0:
            c_name = _class_names[idx]
            top_alternatives.append({
                "class": c_name,
                "label": label_map.get(c_name, c_name),
                "category": category_map.get(c_name, "Other"),
                "probability": p
            })

    all_probs = {_class_names[i]: round(float(probs[i].item() * 100.0), 2) for i in range(len(_class_names))}

    # Policy Tiers:
    # Tier 1 (>=80%): Confident match, high certainty
    # Tier 2 (60% - 79%): Moderate match, verification recommended
    # Tier 3 (<60% or quality issue): Low confidence/uncertain, category NOT forced
    if has_quality_issue:
        confidence_tier = "UNCERTAIN"
        suggested_category = "Other"
        is_low_confidence = True
        requires_user_confirmation = True
        if is_blurry:
            confidence_str = "Image is too blurry for reliable identification"
        elif is_low_light:
            confidence_str = "Image is too dark / underexposed"
        else:
            confidence_str = "Non-photographic or synthetic content detected"
    elif calibrated_conf >= 80.0:
        confidence_tier = "HIGH"
        suggested_category = category_map.get(predicted_class, "Other")
        is_low_confidence = False
        requires_user_confirmation = False
        confidence_str = f"{formatted_label} — {calibrated_conf:.1f}% confidence"
    elif calibrated_conf >= 60.0:
        confidence_tier = "MEDIUM"
        suggested_category = category_map.get(predicted_class, "Other")
        is_low_confidence = False
        requires_user_confirmation = True
        confidence_str = f"{formatted_label} — {calibrated_conf:.1f}% confidence (Verification Recommended)"
    else:
        confidence_tier = "LOW"
        suggested_category = "Other"
        is_low_confidence = True
        requires_user_confirmation = True
        confidence_str = f"{formatted_label} — {calibrated_conf:.1f}% confidence (Uncertain)"

    return {
        "predicted_class": predicted_class if not has_quality_issue else "unrecognized",
        "formatted_label": formatted_label if not has_quality_issue else "Unrecognized Content",
        "suggested_category": suggested_category,
        "confidence": round(calibrated_conf, 2) if not has_quality_issue else 0.0,
        "raw_confidence": round(raw_conf, 2),
        "confidence_tier": confidence_tier,
        "confidence_str": confidence_str,
        "temperature_applied": CALIBRATION_TEMPERATURE,
        "is_low_confidence": is_low_confidence,
        "requires_user_confirmation": requires_user_confirmation,
        "top_alternatives": top_alternatives if not has_quality_issue else [],
        "all_probabilities": all_probs if not has_quality_issue else {},
        "quality_checks": {
            "is_blurry": is_blurry,
            "is_low_light": is_low_light,
            "is_non_natural": is_non_natural,
            "laplacian_variance": round(lap_var, 2),
            "mean_brightness": round(mean_brightness, 2),
            "spatial_diff": round(spatial_diff, 2)
        },
        "model_version": _model_version,
        "device_used": str(device),
        "supported_categories": SUPPORTED_CIVIC_CATEGORIES,
        "missing_dataset_categories": MISSING_DATASET_CATEGORIES
    }
