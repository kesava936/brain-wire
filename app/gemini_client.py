import os
import json
import logging
import httpx
from typing import List, Dict, Any, Optional

logger = logging.getLogger(__name__)

GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"

class GeminiClient:
    def __init__(self):
        self.api_key = os.environ.get("GEMINI_API_KEY")

    def is_configured(self) -> bool:
        return bool(self.api_key)

    async def _make_request(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        if not self.api_key:
            raise ValueError("GEMINI_API_KEY environment variable is not configured.")

        url = f"{GEMINI_API_URL}?key={self.api_key}"
        async with httpx.AsyncClient(timeout=30.0) as client:
            try:
                response = await client.post(url, json=payload)
                if response.status_code != 200:
                    logger.error(f"Gemini API returned status {response.status_code}: {response.text}")
                    try:
                        err_json = response.json()
                        err_msg = err_json.get("error", {}).get("message", response.text)
                    except Exception:
                        err_msg = response.text
                    raise ValueError(f"Gemini API Error: {err_msg}")
                return response.json()
            except httpx.RequestError as e:
                logger.error(f"HTTP request error: {str(e)}")
                raise ValueError(f"Failed to communicate with Gemini API: {str(e)}")

    async def extract_tasks(self, text: str) -> List[Dict[str, Any]]:
        """
        Extract tasks, priorities, time estimates, and suggested times from raw text.
        """
        system_instruction = (
            "You are a highly efficient assistant specializing in unscrambling chaotic schedules and brain dumps. "
            "Analyze the user's text and extract all distinct tasks, commitments, chores, or events. "
            "For each item, determine: "
            "1. title: A concise, actionable title (e.g. 'Draft presentation slides'). "
            "2. original_context: The exact sentence or short snippet from the text that corresponds to this task. "
            "3. priority: Determine if the priority is 'High', 'Medium', or 'Low'. High priority is for time-sensitive, "
            "critical, or explicitly urgent items (e.g. 'needs to be done by 3pm', 'urgent'). Medium is for important but "
            "less urgent tasks. Low is for flexible chores, routine things, or items with no set deadline. "
            "4. time_estimate: Estimate how long this task will take (e.g., '15 mins', '1 hour', '2 hours'). "
            "5. suggested_time: The time of day or order it should be executed based on the user's dump (e.g., '14:30', "
            "'Morning', 'Evening', 'ASAP'). If no time context is provided, suggest a logical order. "
            "6. category: Categorize the task into one of the main sections, e.g. 'Academic', 'Fitness', 'Personal', 'Work', 'Finance', 'Leisure', or 'General'."
        )

        prompt = f"Extract tasks from this text:\n\n{text}"

        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": prompt}
                    ]
                }
            ],
            "systemInstruction": {
                "parts": [
                    {"text": system_instruction}
                ]
            },
            "generationConfig": {
                "responseMimeType": "application/json",
                "responseSchema": {
                    "type": "OBJECT",
                    "properties": {
                        "tasks": {
                            "type": "ARRAY",
                            "items": {
                                "type": "OBJECT",
                                "properties": {
                                    "title": {"type": "STRING"},
                                    "original_context": {"type": "STRING"},
                                    "priority": {"type": "STRING", "enum": ["High", "Medium", "Low"]},
                                    "time_estimate": {"type": "STRING"},
                                    "suggested_time": {"type": "STRING"},
                                    "category": {
                                        "type": "STRING",
                                        "enum": ["Academic", "Fitness", "Personal", "Work", "Finance", "Leisure", "General"]
                                    }
                                },
                                "required": ["title", "original_context", "priority", "time_estimate", "suggested_time", "category"]
                            }
                        }
                    },
                    "required": ["tasks"]
                }
            }
        }

        result = await self._make_request(payload)
        
        try:
            # Safely parse the generated text from Gemini API response
            text_content = result["candidates"][0]["content"]["parts"][0]["text"]
            parsed_data = json.loads(text_content)
            tasks = parsed_data.get("tasks", [])
            
            # Post-process and sanitize category names to remove any potential schema corruption
            allowed_categories = ["Academic", "Fitness", "Personal", "Work", "Finance", "Leisure", "General"]
            for task in tasks:
                if "category" in task and isinstance(task["category"], str):
                    category_str = task["category"].strip()
                    # Match case-insensitively with allowed categories first
                    matched = False
                    for cat in allowed_categories:
                        if category_str.lower().startswith(cat.lower()):
                            task["category"] = cat
                            matched = True
                            break
                    if not matched:
                        # Fallback: clean up trailing characters like )} ] ' ` or braces
                        import re
                        cleaned = re.sub(r'[^a-zA-Z0-9\s-]', '', category_str)
                        cleaned_strip = cleaned.strip()
                        # Capitalize first letter
                        task["category"] = cleaned_strip.capitalize() if cleaned_strip else "General"
                else:
                    task["category"] = "General"
            
            return tasks
        except (KeyError, IndexError, json.JSONDecodeError) as e:
            logger.error(f"Error parsing Gemini response: {e}. Raw response: {result}")
            raise ValueError(f"Unable to parse Gemini structured response: {str(e)}")

    async def generate_action_plan(self, title: str, original_context: str) -> Dict[str, Any]:
        """
        Generate a 3-step action plan and a draft template for a specific task.
        """
        system_instruction = (
            "You are an AI Micro-Agent. Your goal is to take a task and its context and generate an immediate, "
            "highly actionable 3-step execution plan along with a draft, template, email body, list of key questions, or "
            "code snippet that the user can immediately use to start the task."
        )

        prompt = (
            f"Generate a 3-step action plan and immediate draft/starter template for this task:\n"
            f"Task Title: {title}\n"
            f"Context: {original_context}"
        )

        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": prompt}
                    ]
                }
            ],
            "systemInstruction": {
                "parts": [
                    {"text": system_instruction}
                ]
            },
            "generationConfig": {
                "responseMimeType": "application/json",
                "responseSchema": {
                    "type": "OBJECT",
                    "properties": {
                        "step_1": {"type": "STRING"},
                        "step_2": {"type": "STRING"},
                        "step_3": {"type": "STRING"},
                        "draft": {"type": "STRING"}
                    },
                    "required": ["step_1", "step_2", "step_3", "draft"]
                }
            }
        }

        result = await self._make_request(payload)

        try:
            text_content = result["candidates"][0]["content"]["parts"][0]["text"]
            parsed_data = json.loads(text_content)
            return parsed_data
        except (KeyError, IndexError, json.JSONDecodeError) as e:
            logger.error(f"Error parsing Gemini response: {e}. Raw response: {result}")
            raise ValueError(f"Unable to parse Gemini action plan response: {str(e)}")
