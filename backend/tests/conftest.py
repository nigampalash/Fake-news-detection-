import sys
from unittest.mock import MagicMock, mock_open

# Intercept and mock heavy/external dependencies during test collection
mock_modules = [
    'torch',
    'torch.nn',
    'celery',
    'redis',
    'elasticsearch',
    'bleach',
    'structlog',
    'transformers',
    'sentence_transformers'
]

for module_name in mock_modules:
    sys.modules[module_name] = MagicMock()

# Configure basic mocks for classes if needed
import torch
torch.nn.Module = MagicMock
torch.nn.Sequential = MagicMock
torch.nn.Linear = MagicMock
torch.nn.ReLU = MagicMock
torch.nn.Dropout = MagicMock
torch.nn.Softmax = MagicMock

# Mock structlog get_logger to return a clean mock logger
import structlog
structlog.get_logger.return_value = MagicMock()
structlog.PrintLoggerFactory = MagicMock
structlog.processors = MagicMock
structlog.make_filtering_bound_logger = MagicMock

# Configure redis and elasticsearch mocks
import redis
redis.from_url.return_value.get.return_value = None

import elasticsearch
elasticsearch.Elasticsearch.return_value.ping.return_value = False

# Force settings to use SQLite for in-memory DB tests
from app.config import settings
settings.DATABASE_URL = "sqlite:///:memory:"
