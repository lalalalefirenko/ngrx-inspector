import '@angular/compiler';
import { NgModule, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';

@NgModule({ providers: [provideZonelessChangeDetection()] })
class TestEnvironmentModule {}

TestBed.initTestEnvironment(
  [BrowserTestingModule, TestEnvironmentModule],
  platformBrowserTesting(),
  { teardown: { destroyAfterEach: true } },
);
